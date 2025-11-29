import { Role } from '../dto/auth.dto';

export interface CurrentUserPayload {
  userId: string;
  email: string;
  role: Role;
}
