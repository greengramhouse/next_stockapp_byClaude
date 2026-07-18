# คู่มือ Deploy — StockApp

คู่มือ deploy StockApp ขึ้น VPS จริงแบบครบวงจร: CI/CD → GitHub Container Registry (ghcr) → VPS ผ่าน Docker Compose

```
Local (dev)            GitHub Actions              ghcr.io                 VPS (Ubuntu 24.04)
──────────             ──────────────              ───────                 ──────────────────
git push main  ──▶  test → build-and-push  ──▶  :latest (app)      ──▶  docker compose pull + up -d
                                                :migrate (builder)        (db + migrate + app)
```

- **image ที่ CI สร้าง:** `ghcr.io/greengramhouse/next_stockapp_byclaude` (ghcr บังคับตัวพิมพ์เล็ก)
  - `:latest`, `:sha-<short>` → app (runner/standalone, ~298MB)
  - `:migrate`, `:migrate-<sha>` → builder stage (มี prisma CLI + migrations) สำหรับ service migrate
- ไฟล์ที่เกี่ยวข้อง: [`Dockerfile`](../Dockerfile), [`docker-compose.prod.yml`](../docker-compose.prod.yml), [`setup-vps.sh`](../setup-vps.sh), [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

---

## ส่วนที่ 1 — เตรียม SSH key บนเครื่อง local (macOS/Linux)

### 1.1 สร้าง SSH key pair (ED25519)

```bash
# -t ed25519 : อัลกอริทึม (สั้น เร็ว ปลอดภัยกว่า RSA)
# -f         : ที่เก็บ → ได้ stock_app_deploy (private) + stock_app_deploy.pub (public)
# -C         : comment ติดท้าย public key
ssh-keygen -t ed25519 -f ~/.ssh/stock_app_deploy -C "deploy@stock-app"
# จะถามตั้ง passphrase — แนะนำให้ตั้ง (เพิ่ม -N "" ถ้าต้องการแบบไม่มี passphrase)
```

> 🔒 `stock_app_deploy` (private key) ห้ามส่งให้ใคร/ห้ามอัปขึ้น server — อยู่บนเครื่องคุณเท่านั้น
> ตัวที่เอาไปวางบน server คือ `.pub` เท่านั้น

### 1.2 ดู public key เพื่อ copy

```bash
cat ~/.ssh/stock_app_deploy.pub
# macOS copy เข้า clipboard:  cat ~/.ssh/stock_app_deploy.pub | pbcopy
# Linux X11:                  ... | xclip -selection clipboard
# Linux Wayland:              ... | wl-copy
```

เอาข้อความทั้งบรรทัดไปวางใน `setup-vps.sh` ตรงตัวแปร `SSH_PUBLIC_KEY` (แทน `REPLACE_ME`)

### 1.3 สร้าง alias "stockapp" ใน `~/.ssh/config`

```bash
cat >> ~/.ssh/config <<'EOF'

# --- StockApp production VPS ---
Host stockapp
    HostName YOUR_SERVER_IP        # << แก้เป็น IP จริงของ VPS
    User deploy
    IdentityFile ~/.ssh/stock_app_deploy
    Port 22
    IdentitiesOnly yes             # เสนอเฉพาะคีย์นี้ (กัน too many authentication failures)
EOF
chmod 600 ~/.ssh/config
```

จากนั้นเชื่อมต่อด้วย `ssh stockapp` (แทนที่จะพิมพ์ `ssh -i ... -p 22 deploy@ip` ยาว ๆ)

### `authorized_keys` ทำงานยังไง (สรุป)

ไฟล์ `~deploy/.ssh/authorized_keys` บน server เก็บ **public key** ที่อนุญาตให้ล็อกอิน — ตอนล็อกอิน server สุ่ม challenge, เครื่องคุณเซ็นด้วย **private key**, server ตรวจด้วย public key ที่เก็บไว้ → **private key ไม่เคยออกจากเครื่องคุณ** ปลอดภัยกว่ารหัสผ่านมาก ถอนสิทธิ์ = ลบบรรทัดคีย์นั้นออก (SSH ต้องการ perm `.ssh`=700, `authorized_keys`=600)

---

## ส่วนที่ 2 — เตรียม VPS (Ubuntu 24.04 ใหม่)

รัน [`setup-vps.sh`](../setup-vps.sh) บน VPS ด้วยสิทธิ์ root (ทำ: user deploy, SSH key-only, UFW, fail2ban, sshd hardening, ติดตั้ง Docker)

```bash
# บนเครื่อง local — ส่งสคริปต์ขึ้น VPS (ครั้งแรกยังใช้ root/password ที่ผู้ให้บริการให้มา)
scp setup-vps.sh root@YOUR_SERVER_IP:/root/

# ssh เข้า VPS แล้วรัน (⚠️ แก้ SSH_PUBLIC_KEY ในไฟล์ให้เป็นคีย์จริงก่อน ไม่งั้นสคริปต์จะหยุด)
ssh root@YOUR_SERVER_IP
nano setup-vps.sh          # วาง public key จาก 1.2 ลง SSH_PUBLIC_KEY
bash setup-vps.sh
```

> ⚠️ **อย่าเพิ่งปิด session root** จนกว่าจะเปิด terminal ใหม่ทดสอบ `ssh stockapp` ได้สำเร็จ
> (setup-vps.sh ปิด root login + password auth แล้ว ถ้าคีย์ผิดจะเข้าไม่ได้อีก)

---

## ส่วนที่ 3 — ให้ CI สร้าง image (ครั้งแรก)

image จะถูกสร้างอัตโนมัติเมื่อ push เข้า `main`:

```bash
git push origin main
# ดูสถานะ: https://github.com/greengramhouse/next_stockapp_byClaude/actions
```

หลัง CI เขียว จะได้ `:latest` และ `:migrate` บน ghcr

> **NEXT_PUBLIC_APP_URL** ถูกฝังใน image ตอน build — ถ้าใช้โดเมนจริง ตั้ง repo variable
> `NEXT_PUBLIC_APP_URL` (Settings → Secrets and variables → Actions → Variables) แล้วให้ CI build ใหม่

---

## ส่วนที่ 4 — Deploy บน VPS

### 4.1 เตรียมโฟลเดอร์ + ไฟล์

```bash
ssh stockapp                          # login เป็น deploy
mkdir -p ~/stock-app && cd ~/stock-app

# ส่ง docker-compose.prod.yml ขึ้นมา (จากเครื่อง local: scp docker-compose.prod.yml stockapp:~/stock-app/)
```

สร้างไฟล์ `.env` (ไม่อยู่ใน git — ต้องสร้างเองบน VPS):

```bash
cat > .env <<'EOF'
# ===== PostgreSQL =====
POSTGRES_USER=stockuser
POSTGRES_PASSWORD=<รหัสผ่านที่แข็งแรง>
POSTGRES_DB=stockdb

# ===== Better Auth =====
BETTER_AUTH_SECRET=<สุ่ม ≥32 ตัว: openssl rand -base64 32>
BETTER_AUTH_URL=https://your-domain.com
NEXT_PUBLIC_APP_URL=https://your-domain.com

# ===== SMTP (ถ้ามี) =====
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASSWORD=<app password>
EMAIL_FROM=StockApp <you@gmail.com>
EOF
chmod 600 .env
```

### 4.2 Login ghcr + pull + up

```bash
# login ghcr (ถ้า package ยัง private) — ใช้ Personal Access Token ที่มี scope read:packages
echo <YOUR_PAT> | docker login ghcr.io -u greengramhouse --password-stdin

docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d

# ตรวจสถานะ: db=healthy, migrate=exited(0), app=healthy
docker compose -f docker-compose.prod.yml ps
```

ลำดับที่ compose จัดการให้: **db (healthy)** → **migrate (`prisma migrate deploy` แล้วจบ)** → **app**

---

## ส่วนที่ 5 — Reverse proxy + HTTPS

app ฟังที่ `:3000` (UFW เปิด 80/443 ให้แล้ว) — ต่อ reverse proxy ทำ TLS ตัวอย่าง Caddy (auto HTTPS):

```caddyfile
# /etc/caddy/Caddyfile
your-domain.com {
    reverse_proxy 127.0.0.1:3000
}
```

> เพื่อความปลอดภัย เปลี่ยน port mapping ของ app ใน `docker-compose.prod.yml` เป็น `127.0.0.1:3000:3000`
> เพื่อไม่ให้เข้าตรงจากภายนอก (ให้ผ่าน reverse proxy เท่านั้น)

---

## คำสั่งที่ใช้บ่อยบน VPS

```bash
cd ~/stock-app
docker compose -f docker-compose.prod.yml logs -f app     # ดู log แอป
docker compose -f docker-compose.prod.yml pull && \
  docker compose -f docker-compose.prod.yml up -d          # อัปเดตเป็น image ล่าสุด (redeploy)
docker compose -f docker-compose.prod.yml down             # หยุด (เก็บข้อมูลใน volume postgres_data)
docker compose -f docker-compose.prod.yml exec app sh      # เข้า shell ในคอนเทนเนอร์ app
fail2ban-client status sshd                                # ดูสถานะ fail2ban
ufw status verbose                                         # ดู firewall
```

## Redeploy เวอร์ชันใหม่

1. push โค้ดเข้า `main` → CI build+push image ใหม่
2. บน VPS: `docker compose -f docker-compose.prod.yml pull && docker compose -f docker-compose.prod.yml up -d`
   - `migrate` จะรัน `prisma migrate deploy` ให้อัตโนมัติ (apply migration ใหม่ถ้ามี)

> Migration บน prod: service `migrate` รัน **`prisma migrate deploy` เท่านั้น ไม่ seed** (ไม่ยัดข้อมูลตัวอย่างลง prod)
