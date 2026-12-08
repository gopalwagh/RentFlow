
import uuid

from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.room import Room
from app.models.allocation import Allocation
from app.models.tenant import Tenant
from app.models.invoice import Invoice

from app.schemas.room import RoomCreate, RoomResponse, RoomUpdate
from app.schemas.common import APIResponse
from app.schemas.room_history import AllocationHistoryResponse

from app.core.exceptions import NotFoundException, ConflictException

router = APIRouter(prefix="/rooms", tags=["Rooms"])

@router.post("/", 
    response_model=APIResponse[RoomResponse],
    status_code=status.HTTP_201_CREATED
)
def create_room(
    room_data: RoomCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    room = Room(
        name=room_data.name,
        monthly_rent=room_data.monthly_rent,
        capacity=room_data.capacity,
        owner_id=current_user.id
    )

    db.add(room)
    db.commit()
    db.refresh(room)

    return APIResponse(
        success=True,
        message="Room created successfully",
        data=room
    )


@router.get("/", 
    response_model=APIResponse[list[RoomResponse]]
)
def get_rooms(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    limit: int = Query(9, ge=1, le=100),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Room).filter(
        Room.owner_id == current_user.id
    )

    total = query.count()

    rooms = (
        query
        .order_by(Room.id)
        .offset((page-1)*limit)
        .limit(limit)
        .all()
    )

    return APIResponse(
        success=True,
        message="Rooms fetched successfully",
        data=rooms
    )


@router.get("/{room_id}", response_model=APIResponse[RoomResponse])
def get_room(
    room_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    room = db.query(Room).filter(
        Room.id == room_id,
        Room.owner_id == current_user.id
    ).first()

    if not room:
        raise NotFoundException("Room not found")

    return APIResponse(
        success=True,
        message="Room fetched successfully",
        data=room
    )


@router.put("/{room_id}", response_model=APIResponse[RoomResponse])
def update_room(
    room_id: uuid.UUID,
    room_data: RoomUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    room = db.query(Room).filter(
        Room.id == room_id,
        Room.owner_id == current_user.id
    ).first()

    if not room:
        raise NotFoundException("Room not found")

    update_data = room_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(room, field, value)

    # update rent for the exisitng active allocation
    if 'monthly_rent' in update_data:
        active_allocation = (
            db.query(Allocation)
            .filter(
                Allocation.room_id == room.id,
                Allocation.status == 'active'
            )
            .with_for_update()
            .first()
        )

        if active_allocation:
            active_allocation.rent_snapshot = room.monthly_rent
            
    db.commit()
    db.refresh(room)

    return APIResponse(
        success=True,
        message="Room updated successfully",
        data=room
    )


@router.delete("/{room_id}", response_model=APIResponse[None])
def delete_room(
    room_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    room = db.query(Room).filter(
        Room.id == room_id,
        Room.owner_id == current_user.id
    ).first()

    if not room:
        raise NotFoundException("Room not found")

    if room.allocations:
        raise ConflictException(
            "Room cannot be deleted because allocation history exists"
        )

    db.delete(room)
    db.commit()

    return APIResponse(
        success=True,
        message="Room deleted successfully",
        data=None
    )


@router.get("/{room_id}/history",
    response_model= APIResponse[list[AllocationHistoryResponse]]
)
def get_room_history(
    room_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    room = db.query(Room).filter(
        Room.id == room_id,
        Room.owner_id == current_user.id
    ).first()

    if not room:
        raise NotFoundException("Room not found")

    allocations = (
        db.query(Allocation)
        .options(
            joinedload(Allocation.tenant),
            selectinload(Allocation.invoices)
            .selectinload(Invoice.payments)
        )
        .filter(Allocation.room_id == room.id)
        .order_by(Allocation.start_date.desc())
        .all()
    )


    return APIResponse(
        success=True,
        message="Room history fetched successfully",
        data=allocations
    )
