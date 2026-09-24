"""
IMPORTANT: UserOut deliberately excludes hashed_password. Never add a schema
that dumps the full ORM User object — that's how password hashes end up in
an API response during a rushed demo.
"""
import uuid
from datetime import datetime

from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict

from app.models.enums import UserRole, UserStatus


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    organization: Optional[str] = None
    role: UserRole
    status: UserStatus = UserStatus.ACTIVE
    is_active: bool
    assigned_zone_id: Optional[uuid.UUID] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str
    organization: Optional[str] = None
    role: UserRole = UserRole.VIEWER
    assigned_zone_id: Optional[uuid.UUID] = None


class UserSignup(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str
    organization: Optional[str] = None
    requested_role: UserRole = UserRole.OPERATOR
    assigned_zone_id: Optional[uuid.UUID] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    message: str
    reset_token: Optional[str] = None


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


class UpdateUserStatusRequest(BaseModel):
    status: UserStatus


class UpdateUserRoleRequest(BaseModel):
    role: UserRole


class AssignUserZoneRequest(BaseModel):
    assigned_zone_id: Optional[uuid.UUID] = None


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    organization: Optional[str] = None


class UserPasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)
