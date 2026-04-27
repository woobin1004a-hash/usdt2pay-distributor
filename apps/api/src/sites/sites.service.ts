import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { ethers } from 'ethers';
import { Model } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { DEFAULT_NETWORK, VISIBLE_NETWORKS } from '../common/networks';
import { Site } from '../database/schemas/site.schema';
import { CreateSiteDto, UpdateOwnWalletsDto, UpdateSiteDto } from './dto';

@Injectable()
export class SitesService {
  constructor(
    @InjectModel(Site.name) private readonly siteModel: Model<Site>,
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  async list() {
    const sites = await this.siteModel
      .find()
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();
    return sites.map((site) => this.withPaymentLink(site));
  }

  async count() {
    return this.siteModel.countDocuments();
  }

  async findActiveByCode(code: string) {
    const site = await this.siteModel.findOne({
      code: code.toUpperCase(),
      isActive: true,
    });
    if (!site) throw new NotFoundException('Active site not found');
    return site;
  }

  async create(dto: CreateSiteDto) {
    const passwordHash = await this.authService.hashPassword(dto.password);
    try {
      const site = await this.siteModel.create({
        code: dto.code.toUpperCase(),
        name: dto.name,
        username: dto.username,
        passwordHash,
        subdomain: dto.subdomain?.toLowerCase(),
        defaultNetwork: dto.defaultNetwork || 'BSC',
      });
      const result = site.toObject() as unknown as Record<string, unknown>;
      delete result.passwordHash;
      return this.withPaymentLink(result);
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('Site code, username, or subdomain exists');
      }
      throw error;
    }
  }

  async update(code: string, dto: UpdateSiteDto) {
    const update: Record<string, unknown> = { ...dto };
    if (dto.password) {
      update.passwordHash = await this.authService.hashPassword(dto.password);
      delete update.password;
    }
    const site = await this.siteModel
      .findOneAndUpdate({ code: code.toUpperCase() }, update, { new: true })
      .select('-passwordHash');
    if (!site) throw new NotFoundException('Site not found');
    return this.withPaymentLink(site.toObject() as unknown as Record<string, unknown>);
  }

  async findByCodeForPublic(code: string) {
    const site = await this.findActiveByCode(code);
    return this.withPaymentLink({
      code: site.code,
      name: site.name,
      defaultNetwork: site.defaultNetwork || 'BSC',
      isActive: site.isActive,
    });
  }

  async getOwnSite(siteCode: string) {
    const site = await this.siteModel
      .findOne({ code: siteCode.toUpperCase() })
      .select('-passwordHash')
      .lean();
    if (!site) throw new NotFoundException('Site not found');
    return this.withPaymentLink(site);
  }

  async updateOwnWallets(siteCode: string, dto: UpdateOwnWalletsDto) {
    this.validateSettlementWallets(dto);
    const update: Record<string, unknown> = {};
    if (Object.prototype.hasOwnProperty.call(dto, 'tronWalletAddress')) {
      update.tronWalletAddress = dto.tronWalletAddress?.trim() || undefined;
    }
    if (Object.prototype.hasOwnProperty.call(dto, 'evmSettlementWalletAddress')) {
      update.evmSettlementWalletAddress =
        dto.evmSettlementWalletAddress?.trim() || undefined;
    }
    const site = await this.siteModel
      .findOneAndUpdate(
        { code: siteCode.toUpperCase() },
        update,
        { new: true },
      )
      .select('-passwordHash')
      .lean();
    if (!site) throw new NotFoundException('Site not found');
    return this.withPaymentLink(site);
  }

  private validateSettlementWallets(dto: UpdateOwnWalletsDto) {
    const evmAddress = dto.evmSettlementWalletAddress?.trim();
    if (evmAddress && !ethers.isAddress(evmAddress)) {
      throw new BadRequestException('Invalid EVM settlement wallet address');
    }
    const tronAddress = dto.tronWalletAddress?.trim();
    if (tronAddress && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(tronAddress)) {
      throw new BadRequestException('Invalid TRON wallet address');
    }
  }

  private withPaymentLink<T extends Record<string, unknown>>(site: T) {
    const visibleSite: Record<string, unknown> = { ...site };
    delete visibleSite.tronWalletAddress;
    if (!VISIBLE_NETWORKS.includes(String(site['defaultNetwork']) as 'BSC')) {
      visibleSite.defaultNetwork = DEFAULT_NETWORK;
    }
    return {
      ...visibleSite,
      paymentLink: `${this.publicPortalUrl()}/pay/${String(site.code)}`,
    };
  }

  private publicPortalUrl() {
    return (
      this.config.get<string>('PUBLIC_PORTAL_URL') ||
      this.config.get<string>('WEB_APP_URL') ||
      'http://localhost:4011'
    ).replace(/\/$/, '');
  }
}
