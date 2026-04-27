import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { AdminUser } from '../database/schemas/admin-user.schema';
import { Site } from '../database/schemas/site.schema';
import { UserRole } from '../common/roles';
import { LoginDto } from './dto';

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  constructor(
    @InjectModel(AdminUser.name) private readonly adminModel: Model<AdminUser>,
    @InjectModel(Site.name) private readonly siteModel: Model<Site>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const username = this.config.get<string>('INITIAL_ADMIN_USERNAME');
    const password = this.config.get<string>('INITIAL_ADMIN_PASSWORD');
    if (username && password) {
      const existing = await this.adminModel.exists({ username });
      if (!existing) await this.createInitialAdmin(username, password);
    }
  }

  async hashPassword(password: string) {
    return bcrypt.hash(password, 12);
  }

  async createInitialAdmin(username: string, password: string) {
    if (password.length < 12) {
      throw new BadRequestException('Initial admin password must be 12+ chars');
    }
    const passwordHash = await this.hashPassword(password);
    return this.adminModel.findOneAndUpdate(
      { username },
      { username, passwordHash, role: UserRole.ADMIN },
      { upsert: true, new: true },
    );
  }

  async loginAdmin(dto: LoginDto) {
    const user = await this.adminModel.findOne({ username: dto.username });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueToken({
      sub: String((user as any)._id),
      username: user.username,
      role: user.role,
    });
  }

  async loginSite(dto: LoginDto) {
    const site = await this.siteModel.findOne({
      username: dto.username,
      isActive: true,
    });
    if (!site || !(await bcrypt.compare(dto.password, site.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueToken({
      sub: String((site as any)._id),
      username: site.username,
      role: UserRole.SITE,
      siteCode: site.code,
    });
  }

  async verifyCurrentPassword(input: {
    userId: string;
    role: UserRole;
    password?: string;
    siteCode?: string;
  }) {
    if (!input.password) {
      throw new UnauthorizedException('Password confirmation is required');
    }

    if (input.role === UserRole.ADMIN) {
      const user = await this.adminModel.findById(input.userId);
      if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
        throw new UnauthorizedException('Invalid password confirmation');
      }
      return;
    }

    if (input.role === UserRole.SITE) {
      const site = await this.siteModel.findOne({
        _id: input.userId,
        code: input.siteCode,
        isActive: true,
      });
      if (!site || !(await bcrypt.compare(input.password, site.passwordHash))) {
        throw new UnauthorizedException('Invalid password confirmation');
      }
      return;
    }

    throw new UnauthorizedException('Invalid role');
  }

  private issueToken(payload: {
    sub: string;
    username: string;
    role: UserRole;
    siteCode?: string;
  }) {
    return {
      accessToken: this.jwtService.sign(payload),
      user: payload,
    };
  }
}
