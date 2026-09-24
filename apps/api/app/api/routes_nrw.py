import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_role
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.nrw_record import NRWRecord
from app.models.user import User
from app.schemas.nrw import NRWCalculateRequest, NRWRecordOut
from app.services.nrw_service import calculate_nrw, InsufficientDataError

router = APIRouter(prefix="/nrw", tags=["nrw"])

_writer = require_role([UserRole.ADMIN, UserRole.ENGINEER])


@router.post("/calculate", response_model=NRWRecordOut, status_code=status.HTTP_201_CREATED)
async def trigger_nrw_calculation(
    payload: NRWCalculateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(_writer),
):
    try:
        record = await calculate_nrw(db, payload.zone_id, payload.period_start, payload.period_end)
    except InsufficientDataError as e:
        # 422, not 500 — this is a valid, expected outcome (not enough sensor
        # history yet), not a server bug. Distinguishing the two matters for
        # anyone building against this API.
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(e))
    return record


@router.get("/{zone_id}", response_model=list[NRWRecordOut])
async def list_nrw_records(
    zone_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),  # any authenticated role can view
):
    result = await db.execute(
        select(NRWRecord).where(NRWRecord.zone_id == zone_id).order_by(NRWRecord.period_start.desc())
    )
    return result.scalars().all()
