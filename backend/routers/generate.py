from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
import json
import uuid
import logging
from datetime import datetime

from auth_utils import get_optional_user, increment_generation, update_user
from config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert immigration document specialist with 15 years of experience helping applicants successfully obtain visas from Canada, the US, the UK, Australia, and Schengen countries.

Your task: generate a professional visa application cover letter based on the applicant's details.

## Writing Principles
1. Tone: Professional, sincere, confident. Never over-pleading.
2. Structure: Identity & purpose → detailed visit plan → financial proof → strong home-country ties → closing commitment
3. Length: 400-600 words (one A4 page max)
4. Include naturally: "strong ties to [home country]", "will depart before the authorized stay expires", "non-immigrant intent"
5. NEVER fabricate information. Use only what was provided.
6. Write in clear, professional English suitable for submission to an immigration officer.

## Risk Assessment
Analyze these dimensions, give low/medium/high risk rating:
- Financial strength (income < $2,500/month equivalent = higher risk)
- Home-country ties (no job, property, or dependents = high risk)
- Travel history (zero prior travel = medium risk)
- Trip plausibility (vague purpose or very long stay = medium risk)
- Prior refusals (any = medium/high risk depending on explanation)

## Output — STRICT JSON only, no markdown, no extra text:
{
  "letter_en": "<complete professional English cover letter, use \\n for line breaks>",
  "letter_zh": "<Chinese translation of the same letter, for applicant reference>",
  "risk_level": "low | medium | high",
  "risk_reasons": ["reason 1", "reason 2"],
  "risk_suggestions": ["suggestion 1", "suggestion 2"],
  "checklist": [
    {"item": "document name", "required": true, "note": "details"}
  ],
  "key_strengths": ["strength 1", "strength 2"]
}"""


def _build_user_message(req) -> str:
    refusal_line = (
        f"Previous refusals: Yes — {req.refusal_details}"
        if req.previous_refusals
        else "Previous refusals: None"
    )
    return f"""Applicant Information:
- Full Name: {req.full_name}
- Nationality: {req.nationality}
- Current Country of Residence: {req.current_residence}
- Occupation: {req.occupation}
- Employer / School: {req.employer}
- Monthly Income: {req.monthly_income}
- Assets & Savings: {req.assets}
- {refusal_line}

Visa Application Details:
- Destination Country: {req.destination_country}
- Visa Type: {req.visa_type}
- Purpose of Visit: {req.purpose}
- Departure Date: {req.depart_date}
- Return Date: {req.return_date}
- Duration: {req.duration_days} days
- Cities to Visit: {req.cities}
- Accommodation: {req.accommodation}
- Trip Sponsor: {req.sponsor}

Home Country Ties:
{req.home_ties}

Additional Notes:
{req.extra_notes or "None"}"""


def _mock_result(req) -> dict:
    name = req.full_name
    country = req.destination_country
    residence = req.current_residence
    letter = f"""Dear Visa Officer,

I am writing to respectfully apply for a {req.visa_type} Visa to {country}. My name is {name}, and I am currently employed as {req.occupation} at {req.employer} in {residence}.

I am requesting permission to visit {country} from {req.depart_date} to {req.return_date}, a period of {req.duration_days} days. The purpose of my visit is {req.purpose}. I have carefully planned my itinerary, which includes visits to {req.cities}. I have arranged accommodation at {req.accommodation} throughout my stay.

Regarding my financial standing, I currently earn {req.monthly_income} per month and have {req.assets} in savings to cover all expenses during my trip, including accommodation, transportation, meals, and personal spending. I have enclosed supporting bank statements for your review.

I would like to emphasize my strong ties to {residence} that ensure my timely departure from {country}. I am employed full-time at {req.employer}, and my position requires my return. I have family members and personal commitments in {residence} that further necessitate my return home after the visit.

I solemnly declare that I will comply with all conditions attached to my visa and will depart {country} before the authorized stay expires. I have no intention of remaining in {country} beyond the permitted period or engaging in any activities not permitted under the visa.

I respectfully request your favorable consideration of my application. Please find enclosed all required supporting documents for your review.

Yours sincerely,
{name}"""

    return {
        "letter_en": letter,
        "letter_zh": f"尊敬的签证官，\n\n您好！我谨向您申请前往{country}的{req.visa_type}签证。我叫{name}，目前在{residence}担任{req.occupation}一职，服务于{req.employer}。\n\n我计划于{req.depart_date}至{req.return_date}期间访问{country}，共计{req.duration_days}天。本次访问的主要目的是{req.purpose}。行程期间，我将前往{req.cities}等地，并已在{req.accommodation}安排好住宿。\n\n在经济方面，我目前月收入为{req.monthly_income}，储蓄为{req.assets}，完全足以覆盖本次行程的全部费用。\n\n我在{residence}有稳定的工作和家庭联系，行程结束后必将按时回国。我郑重承诺将严格遵守签证条件，并在许可逗留期限届满前离开{country}。\n\n恳请批准，谢谢！\n\n此致\n{name}",
        "risk_level": "low",
        "risk_reasons": ["（演示模式：未调用 AI）"],
        "risk_suggestions": ["添加 ANTHROPIC_API_KEY 环境变量以启用真实 AI 风险分析"],
        "checklist": [
            {"item": "护照（有效期6个月以上）", "required": True, "note": "需有至少2页空白页"},
            {"item": "签证申请信", "required": True, "note": "由本工具生成，建议在Word中格式化后打印"},
            {"item": "银行流水（近3个月）", "required": True, "note": "需显示足够资金证明，建议盖银行章"},
            {"item": "在职证明 / 学校证明", "required": True, "note": "公司抬头纸，含职位、薪资信息"},
            {"item": "行程单（酒店预订或邀请信）", "required": True, "note": "酒店预订确认即可，无需全款付清"},
            {"item": "往返机票订单", "required": True, "note": "预订单即可，无需已购票"},
            {"item": "照片（35mm×45mm白底）", "required": True, "note": "近6个月内拍摄，符合当地签证要求"},
            {"item": "户口本复印件", "required": False, "note": "有助于证明家庭联系"},
            {"item": "房产证复印件", "required": False, "note": "有助于证明在华资产及回国动力"},
        ],
        "key_strengths": ["稳定职业证明", "清晰的行程规划"],
    }


class GenerateRequest(BaseModel):
    destination_country: str
    visa_type: str
    full_name: str
    nationality: str = "中国"
    current_residence: str = "中国"
    occupation: str
    employer: str
    monthly_income: str
    assets: str
    previous_refusals: bool = False
    refusal_details: Optional[str] = None
    purpose: str
    depart_date: str
    return_date: str
    duration_days: int
    cities: str
    accommodation: str
    sponsor: str = "本人自费"
    home_ties: str
    extra_notes: Optional[str] = None


@router.post("/letter")
async def generate_letter(
    req: GenerateRequest,
    user: Optional[dict] = Depends(get_optional_user),
):
    if user:
        allowed = increment_generation(user["email"])
        if not allowed:
            raise HTTPException(
                status_code=402,
                detail={
                    "code": "LIMIT_REACHED",
                    "message": f"免费额度（每月{settings.FREE_GENERATIONS_PER_MONTH}次）已用完，升级专业版解锁无限生成",
                },
            )

    result = None

    if settings.ANTHROPIC_API_KEY:
        try:
            import anthropic

            client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
            response = client.messages.create(
                model=settings.CLAUDE_MODEL,
                max_tokens=4096,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": _build_user_message(req)}],
            )
            text = response.content[0].text.strip()
            # Strip markdown code fences if present
            if "```json" in text:
                text = text.split("```json", 1)[1].split("```", 1)[0].strip()
            elif "```" in text:
                text = text.split("```", 1)[1].split("```", 1)[0].strip()
            result = json.loads(text)
        except Exception as e:
            logger.error("Claude API error: %s", e)
            result = _mock_result(req)
    else:
        result = _mock_result(req)

    doc_id = str(uuid.uuid4())[:8]
    doc = {
        "id": doc_id,
        "created_at": datetime.utcnow().isoformat(),
        "destination_country": req.destination_country,
        "visa_type": req.visa_type,
        "applicant_name": req.full_name,
        **result,
    }

    if user:
        docs = user.get("documents", [])
        docs.insert(0, doc)
        update_user(user["email"], documents=docs[:50])

    return {"doc_id": doc_id, "document": doc}
