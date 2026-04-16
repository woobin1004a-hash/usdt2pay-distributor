# XTraders Payment Integration

USDT 결제 게이트웨이를 위한 XTraders External Payment API 연동 페이지입니다.

## 주요 기능

- ✅ 결제 세션 생성 및 관리
- ✅ 실시간 결제 상태 추적
- ✅ 웹훅을 통한 결제 이벤트 수신
- ✅ 다중 네트워크 지원 (TRON, BSC, Ethereum, Solana)
- ✅ 거래 해시 검증
- ✅ 모던한 반응형 UI

## 기술 스택

### 백엔드
- Node.js + Express
- XTraders API 연동
- 웹훅 서명 검증

### 프론트엔드
- React + Vite
- Axios (HTTP 클라이언트)
- Lucide React (아이콘)

## 설치 및 실행

### 1. 의존성 설치

```bash
# 루트 디렉토리에서 백엔드 의존성 설치
npm install

# 클라이언트 의존성 설치
cd client
npm install
cd ..
```

### 2. 환경 변수 설정

`.env.example` 파일을 `.env`로 복사하고 필요한 값을 입력하세요:

```bash
cp .env.example .env
```

`.env` 파일 내용:

```env
# XTraders API Configuration
XTRADERS_API_KEY=your_api_key_here
XTRADERS_API_URL=https://api.xtraders.io
DESTINATION_WALLET_ADDRESS=TRxxxxxxxxxxxxxxxxxxxxxxxxx

# Server Configuration
PORT=3000
WEBHOOK_URL=https://yourdomain.com/webhooks/xtraders

# Frontend URL
CLIENT_URL=http://localhost:5173
```

### 3. 개발 서버 실행

```bash
# 백엔드와 프론트엔드 동시 실행
npm run dev
```

또는 개별 실행:

```bash
# 백엔드만 실행
npm run server

# 프론트엔드만 실행 (새 터미널)
npm run client
```

### 4. 접속

- **프론트엔드**: http://localhost:5173
- **백엔드 API**: http://localhost:3000
- **웹훅 엔드포인트**: http://localhost:3000/webhooks/xtraders

## API 엔드포인트

### 결제 세션 생성
```http
POST /api/payment/create-session
Content-Type: application/json

{
  "orderRef": "ORDER-001",
  "amount": 50.00,
  "fiatAmount": 60000,
  "destinationWalletAddress": "TRxxxxxxxxx...",
  "shopperIdentifier": "user-12345",
  "preferredNetwork": "TRON"
}
```

### 세션 상태 조회
```http
GET /api/payment/session/:sessionId
```

### 거래 해시 검증
```http
POST /api/payment/verify-txid/:sessionId
Content-Type: application/json

{
  "transactionHash": "aaaaabbbbbbcccccdddddd..."
}
```

### 모든 세션 조회
```http
GET /api/sessions
```

## 웹훅 이벤트

XTraders는 다음 이벤트를 웹훅으로 전송합니다:

- `session.matched` - 거래자와 매칭됨
- `session.confirmed` - 거래 확정 (법정화폐 전송 단계)
- `session.completed` - 결제 완료 (USDT 전송됨)
- `session.expired` - 세션 만료
- `session.trade_cancelled` - 거래 취소 (재시도 가능)

## 지원 네트워크

| 네트워크 | 별칭 | 지갑 타입 |
|---------|------|----------|
| TRON | tron, trx, trc20 | TRON 주소 |
| BSC | bsc, bnb, bep20 | EVM 주소 |
| Ethereum | ethereum, eth, erc20 | EVM 주소 |
| Solana | solana, sol | Solana 주소 |

## 프로젝트 구조

```
xtraders-payment-integration/
├── server/
│   └── index.js              # Express 백엔드 서버
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── PaymentForm.jsx      # 결제 세션 생성 폼
│   │   │   └── PaymentStatus.jsx    # 결제 상태 표시
│   │   ├── App.jsx           # 메인 앱 컴포넌트
│   │   └── App.css           # 스타일시트
│   └── package.json
├── package.json
├── .env.example
└── README.md
```

## 보안 고려사항

1. **API 키 보안**: `.env` 파일을 절대 커밋하지 마세요
2. **웹훅 서명 검증**: 모든 웹훅 요청의 서명을 검증합니다
3. **HTTPS 사용**: 프로덕션에서는 반드시 HTTPS를 사용하세요
4. **CORS 설정**: 허용된 도메인만 API에 접근할 수 있도록 설정하세요

## 프로덕션 배포

### 백엔드 배포

```bash
# 프로덕션 모드로 실행
npm start
```

### 프론트엔드 빌드

```bash
cd client
npm run build
```

빌드된 파일은 `client/dist` 디렉토리에 생성됩니다.

## 문제 해결

### 웹훅이 수신되지 않는 경우
- 로컬 개발 시 ngrok 등을 사용하여 공개 URL 생성
- XTraders 계정에서 웹훅 URL이 올바르게 설정되었는지 확인

### API 키 오류
- `.env` 파일에 올바른 API 키가 설정되었는지 확인
- XTraders 계정 관리자에게 API 키 발급 요청

### CORS 오류
- 백엔드의 CORS 설정에서 프론트엔드 URL이 허용되었는지 확인

## 라이선스

ISC

## 지원

기술 지원이나 API 키 발급은 XTraders 계정 관리자에게 문의하세요.
