"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var WalletService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const ethers_1 = require("ethers");
const mongoose_2 = require("mongoose");
const auth_service_1 = require("../auth/auth.service");
const pagination_1 = require("../common/pagination");
const counter_schema_1 = require("../database/schemas/counter.schema");
const wallet_assignment_schema_1 = require("../database/schemas/wallet-assignment.schema");
let WalletService = WalletService_1 = class WalletService {
    assignmentModel;
    counterModel;
    authService;
    logger = new common_1.Logger(WalletService_1.name);
    mnemonic;
    bscRpcUrl;
    bscUsdtContractAddress;
    erc20Abi = [
        'function balanceOf(address account) view returns (uint256)',
        'function decimals() view returns (uint8)',
        'function symbol() view returns (string)',
    ];
    constructor(config, assignmentModel, counterModel, authService) {
        this.assignmentModel = assignmentModel;
        this.counterModel = counterModel;
        this.authService = authService;
        this.mnemonic = config.get('WALLET_MNEMONIC') || undefined;
        this.bscRpcUrl = config.get('BSC_RPC_URL') || undefined;
        this.bscUsdtContractAddress =
            config.get('BSC_USDT_CONTRACT_ADDRESS') || undefined;
    }
    async listAssignments(query) {
        const filter = query.siteCode ? { siteCode: query.siteCode.toUpperCase() } : {};
        const { page, limit, skip } = (0, pagination_1.resolvePagination)(query);
        const [items, total] = await Promise.all([
            this.assignmentModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            this.assignmentModel.countDocuments(filter),
        ]);
        return (0, pagination_1.paginated)(items, { page, limit, total });
    }
    async assignForSession(input) {
        const siteCode = input.siteCode.toUpperCase();
        const existing = await this.assignmentModel.findOne({
            siteCode,
            orderRef: input.orderRef,
        });
        if (existing) {
            this.logger.log('Reusing existing wallet assignment', {
                siteCode,
                orderRef: input.orderRef,
                network: existing.network,
                walletIndex: existing.walletIndex,
                walletAddress: existing.walletAddress,
            });
            return existing;
        }
        if (!this.mnemonic) {
            this.logger.warn('Wallet assignment failed: WALLET_MNEMONIC is missing', {
                siteCode,
                orderRef: input.orderRef,
                network: input.network,
            });
            throw new common_1.ServiceUnavailableException('WALLET_MNEMONIC is required for generated wallet assignment');
        }
        const counter = await this.counterModel.findOneAndUpdate({ key: 'walletIndex' }, { $inc: { value: 1 } }, { new: true, upsert: true, setDefaultsOnInsert: true });
        const walletIndex = counter.value;
        const walletAddress = this.deriveAddress(walletIndex);
        this.logger.log('Derived wallet assignment address', {
            siteCode,
            orderRef: input.orderRef,
            network: input.network,
            walletIndex,
            walletAddress,
        });
        try {
            const created = await this.assignmentModel.create({
                siteCode,
                orderRef: input.orderRef,
                partnerShopperIdentifier: input.partnerShopperIdentifier,
                walletIndex,
                walletAddress,
                network: input.network,
            });
            this.logger.log('Created wallet assignment', {
                siteCode,
                orderRef: input.orderRef,
                network: input.network,
                walletIndex,
                walletAddress,
                assignmentId: String(created._id),
            });
            return created;
        }
        catch (error) {
            if (error?.code === 11000) {
                const duplicate = await this.assignmentModel.findOne({
                    siteCode,
                    orderRef: input.orderRef,
                });
                if (duplicate) {
                    this.logger.warn('Wallet assignment duplicate detected; reusing record', {
                        siteCode,
                        orderRef: input.orderRef,
                        network: duplicate.network,
                        walletIndex: duplicate.walletIndex,
                        walletAddress: duplicate.walletAddress,
                    });
                    return duplicate;
                }
            }
            this.logger.error(error instanceof Error ? error.message : 'Wallet assignment failed', error instanceof Error ? error.stack : undefined, {
                siteCode,
                orderRef: input.orderRef,
                network: input.network,
            });
            throw error;
        }
    }
    async getAssignmentBalance(id, siteCode) {
        const assignment = await this.findScopedAssignment(id, siteCode);
        if (assignment.network.toUpperCase() !== 'BSC') {
            this.logger.warn('Balance lookup rejected for non-BSC assignment', {
                assignmentId: id,
                siteCode,
                network: assignment.network,
                walletAddress: assignment.walletAddress,
            });
            throw new common_1.BadRequestException('Balance lookup is only configured for BSC');
        }
        if (!this.bscRpcUrl || !this.bscUsdtContractAddress) {
            this.logger.warn('Balance lookup failed: BSC config is incomplete', {
                assignmentId: id,
                siteCode,
                walletAddress: assignment.walletAddress,
                hasRpcUrl: !!this.bscRpcUrl,
                hasUsdtContract: !!this.bscUsdtContractAddress,
            });
            throw new common_1.ServiceUnavailableException('BSC_RPC_URL and BSC_USDT_CONTRACT_ADDRESS are required for balance lookup');
        }
        this.logger.log('Reading BSC wallet balances', {
            assignmentId: id,
            siteCode: assignment.siteCode,
            walletIndex: assignment.walletIndex,
            walletAddress: assignment.walletAddress,
            tokenAddress: this.bscUsdtContractAddress,
        });
        const provider = new ethers_1.ethers.JsonRpcProvider(this.bscRpcUrl);
        const token = new ethers_1.ethers.Contract(this.bscUsdtContractAddress, this.erc20Abi, provider);
        const [nativeBalance, tokenBalance, tokenDecimalsRaw, tokenSymbol] = await Promise.all([
            provider.getBalance(assignment.walletAddress),
            token.balanceOf(assignment.walletAddress),
            token.decimals(),
            token.symbol(),
        ]);
        const tokenDecimals = Number(tokenDecimalsRaw);
        this.logger.log('Read BSC wallet balances', {
            assignmentId: id,
            siteCode: assignment.siteCode,
            walletIndex: assignment.walletIndex,
            walletAddress: assignment.walletAddress,
            nativeRaw: nativeBalance.toString(),
            nativeFormatted: ethers_1.ethers.formatEther(nativeBalance),
            tokenSymbol,
            tokenRaw: tokenBalance.toString(),
            tokenFormatted: ethers_1.ethers.formatUnits(tokenBalance, tokenDecimals),
            tokenDecimals,
        });
        return {
            walletIndex: assignment.walletIndex,
            walletAddress: assignment.walletAddress,
            network: assignment.network,
            native: {
                symbol: 'BNB',
                raw: nativeBalance.toString(),
                formatted: ethers_1.ethers.formatEther(nativeBalance),
            },
            token: {
                symbol: tokenSymbol,
                contractAddress: this.bscUsdtContractAddress,
                raw: tokenBalance.toString(),
                formatted: ethers_1.ethers.formatUnits(tokenBalance, tokenDecimals),
                decimals: tokenDecimals,
            },
        };
    }
    async exportPrivateKey(input) {
        if (input.confirmation !== 'EXPORT_PRIVATE_KEY') {
            this.logger.warn('Private key export rejected: confirmation mismatch', {
                assignmentId: input.id,
                userId: input.user.sub,
                role: input.user.role,
                siteCode: input.siteCode,
            });
            throw new common_1.BadRequestException('Private key export confirmation is required');
        }
        if (!this.mnemonic) {
            this.logger.warn('Private key export failed: WALLET_MNEMONIC is missing', {
                assignmentId: input.id,
                userId: input.user.sub,
                role: input.user.role,
                siteCode: input.siteCode,
            });
            throw new common_1.ServiceUnavailableException('WALLET_MNEMONIC is required for private key export');
        }
        const assignment = await this.findScopedAssignment(input.id, input.siteCode);
        if (!input.walletAddress ||
            input.walletAddress.toLowerCase() !== assignment.walletAddress.toLowerCase()) {
            this.logger.warn('Private key export rejected: wallet confirmation mismatch', {
                assignmentId: input.id,
                userId: input.user.sub,
                role: input.user.role,
                siteCode: input.siteCode,
                expectedWalletAddress: assignment.walletAddress,
            });
            throw new common_1.BadRequestException('Wallet address confirmation does not match');
        }
        await this.authService.verifyCurrentPassword({
            userId: input.user.sub,
            role: input.user.role,
            siteCode: input.user.siteCode,
            password: input.password,
        });
        const wallet = this.deriveWallet(assignment.walletIndex);
        if (wallet.address.toLowerCase() !== assignment.walletAddress.toLowerCase()) {
            this.logger.error('Private key export failed: mnemonic address mismatch', {
                assignmentId: input.id,
                userId: input.user.sub,
                role: input.user.role,
                siteCode: input.siteCode,
                walletIndex: assignment.walletIndex,
                storedWalletAddress: assignment.walletAddress,
                derivedWalletAddress: wallet.address,
            });
            throw new common_1.ServiceUnavailableException('Configured mnemonic does not match this wallet assignment');
        }
        this.logger.warn('Private key exported', {
            assignmentId: input.id,
            userId: input.user.sub,
            role: input.user.role,
            siteCode: input.siteCode,
            walletIndex: assignment.walletIndex,
            walletAddress: assignment.walletAddress,
        });
        return {
            walletIndex: assignment.walletIndex,
            walletAddress: assignment.walletAddress,
            network: assignment.network,
            privateKey: wallet.privateKey,
        };
    }
    async findScopedAssignment(id, siteCode) {
        const filter = { _id: id };
        if (siteCode)
            filter.siteCode = siteCode.toUpperCase();
        const assignment = await this.assignmentModel.findOne(filter).lean();
        if (!assignment) {
            throw new common_1.NotFoundException('Wallet assignment not found');
        }
        return assignment;
    }
    deriveAddress(index) {
        return this.deriveWallet(index).address;
    }
    deriveWallet(index) {
        const root = ethers_1.ethers.HDNodeWallet.fromPhrase(this.mnemonic);
        return root.deriveChild(index);
    }
};
exports.WalletService = WalletService;
exports.WalletService = WalletService = WalletService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, mongoose_1.InjectModel)(wallet_assignment_schema_1.WalletAssignment.name)),
    __param(2, (0, mongoose_1.InjectModel)(counter_schema_1.Counter.name)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        mongoose_2.Model,
        mongoose_2.Model,
        auth_service_1.AuthService])
], WalletService);
//# sourceMappingURL=wallet.service.js.map