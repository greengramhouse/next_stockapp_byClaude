#!/usr/bin/env bash
#
# setup-vps.sh — hardening VPS Ubuntu 24.04 ใหม่เอี่ยมสำหรับ deploy
# รันด้วย root: sudo bash setup-vps.sh
#
# ⚠️ สำคัญมาก: แก้ตัวแปร SSH_PUBLIC_KEY ด้านล่างให้เป็น public key จริงของคุณก่อนรัน
#    ไม่งั้นสคริปต์จะหยุดทันที (กันไม่ให้ล็อกตัวเองออกจาก VPS หลังปิด password login)

set -euo pipefail

# ─────────────────────────────────────────────────────────────
# ค่าตั้งต้น — แก้ตรงนี้
# ─────────────────────────────────────────────────────────────
DEPLOY_USER="deploy"

# วาง public key จริงตรงนี้ (เช่นจาก ~/.ssh/id_ed25519.pub ในเครื่องคุณ)
# ต้องแทนที่คำว่า REPLACE_ME ทั้งหมดก่อนรัน
SSH_PUBLIC_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOBkLsTgULkrt4Ilsg+Vab3DMSVkRd6+ce/OAL98Q/Mu deploy@stock-app"

# ─────────────────────────────────────────────────────────────
# ตัวช่วยแสดงสถานะ (สี + ตัวนับ step)
# ─────────────────────────────────────────────────────────────
STEP=0
log()  { STEP=$((STEP + 1)); echo -e "\n\033[1;32m[${STEP}] ==>\033[0m $*"; }
info() { echo -e "    \033[0;36m$*\033[0m"; }
warn() { echo -e "\033[1;33m[!] $*\033[0m" >&2; }
err()  { echo -e "\033[1;31m[x] $*\033[0m" >&2; }

# ─────────────────────────────────────────────────────────────
# ตรวจก่อนเริ่ม: ต้องเป็น root + ต้องใส่ key จริงแล้ว
# ─────────────────────────────────────────────────────────────
if [[ "${EUID}" -ne 0 ]]; then
  err "ต้องรันด้วยสิทธิ์ root — ใช้: sudo bash setup-vps.sh"
  exit 1
fi

# กันล็อกตัวเอง: ถ้ายังเป็น placeholder ให้หยุดทันที
if [[ "${SSH_PUBLIC_KEY}" == *"REPLACE_ME"* ]]; then
  err "ยังไม่ได้ใส่ public key จริง (พบ placeholder REPLACE_ME)"
  err "แก้ตัวแปร SSH_PUBLIC_KEY ให้เป็นคีย์จริงก่อน มิฉะนั้นจะเข้า VPS ไม่ได้อีกหลังปิด password login"
  exit 1
fi

# ไม่ให้ apt ถาม prompt ระหว่างติดตั้ง
export DEBIAN_FRONTEND=noninteractive

echo -e "\n\033[1;34m===== เริ่ม hardening VPS (user=${DEPLOY_USER}) =====\033[0m"

# อัปเดตรายการแพ็กเกจก่อน (ครั้งเดียว)
log "อัปเดต apt package index"
apt-get update -y

# ─────────────────────────────────────────────────────────────
# 1) สร้าง user 'deploy' และเพิ่มเข้ากลุ่ม sudo
# ─────────────────────────────────────────────────────────────
log "สร้าง user '${DEPLOY_USER}' และเพิ่มเข้ากลุ่ม sudo"
if id -u "${DEPLOY_USER}" >/dev/null 2>&1; then
  info "user '${DEPLOY_USER}' มีอยู่แล้ว — ข้ามการสร้าง"
else
  # --disabled-password = ไม่มีรหัสผ่าน (ล็อกอินผ่าน SSH key เท่านั้น)
  adduser --disabled-password --gecos "" "${DEPLOY_USER}"
  info "สร้าง user เรียบร้อย"
fi
usermod -aG sudo "${DEPLOY_USER}"
info "เพิ่ม '${DEPLOY_USER}' เข้ากลุ่ม sudo แล้ว"

# user ถูกสร้างแบบ --disabled-password (login ผ่าน SSH key เท่านั้น) จึงไม่มีรหัสให้ sudo ถาม
# ต้องตั้ง NOPASSWD ไม่งั้น sudo ใช้ไม่ได้เลย และเมื่อปิด root login แล้วจะไม่มีทางยกสิทธิ์ (ล็อกตัวเอง)
SUDOERS_FILE="/etc/sudoers.d/${DEPLOY_USER}"
echo "${DEPLOY_USER} ALL=(ALL) NOPASSWD:ALL" > "${SUDOERS_FILE}"
chmod 440 "${SUDOERS_FILE}"
# ตรวจ syntax sudoers ก่อน (ถ้าพังจะทำให้ sudo ใช้ไม่ได้ทั้งเครื่อง) — ไม่ผ่านให้ลบทิ้ง
if ! visudo -cf "${SUDOERS_FILE}"; then
  err "sudoers ${SUDOERS_FILE} ไม่ผ่านการตรวจสอบ — ลบทิ้งเพื่อความปลอดภัย"
  rm -f "${SUDOERS_FILE}"
  exit 1
fi
info "ตั้ง NOPASSWD sudo ให้ '${DEPLOY_USER}' แล้ว (${SUDOERS_FILE})"

# ─────────────────────────────────────────────────────────────
# 2) สร้าง .ssh และวาง public key ลง authorized_keys
# 3) ตั้ง permission: .ssh=700, authorized_keys=600
# ─────────────────────────────────────────────────────────────
log "ตั้งค่า SSH key ให้ '${DEPLOY_USER}' (.ssh 700, authorized_keys 600)"
DEPLOY_HOME="$(getent passwd "${DEPLOY_USER}" | cut -d: -f6)"
SSH_DIR="${DEPLOY_HOME}/.ssh"
AUTH_KEYS="${SSH_DIR}/authorized_keys"

# สร้างโฟลเดอร์ .ssh พร้อม perm 700 และเจ้าของเป็น deploy
install -d -m 700 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${SSH_DIR}"

# ใส่คีย์แบบไม่ซ้ำ (idempotent — รันซ้ำได้ไม่เพิ่มบรรทัดซ้ำ)
touch "${AUTH_KEYS}"
if grep -qxF "${SSH_PUBLIC_KEY}" "${AUTH_KEYS}"; then
  info "public key นี้มีอยู่ใน authorized_keys แล้ว"
else
  echo "${SSH_PUBLIC_KEY}" >> "${AUTH_KEYS}"
  info "เพิ่ม public key ลง authorized_keys แล้ว"
fi

# ตั้ง permission และเจ้าของให้ถูกต้อง (SSH เข้มเรื่องนี้ ถ้าหลวมจะไม่ยอมใช้คีย์)
chmod 600 "${AUTH_KEYS}"
chown -R "${DEPLOY_USER}:${DEPLOY_USER}" "${SSH_DIR}"
info "ตั้ง permission/owner เรียบร้อย"

# ─────────────────────────────────────────────────────────────
# 4) ตั้งค่า UFW: อนุญาต OpenSSH, 80/tcp, 443/tcp แล้ว enable
#    (อนุญาต OpenSSH ก่อน enable เสมอ — กันตัวเองหลุดตอนเปิด firewall)
# ─────────────────────────────────────────────────────────────
log "ติดตั้ง/ตั้งค่า UFW firewall (OpenSSH, 80, 443)"
apt-get install -y ufw
ufw allow OpenSSH
info "อนุญาต OpenSSH (22/tcp)"
ufw allow 80/tcp
info "อนุญาต HTTP (80/tcp)"
ufw allow 443/tcp
info "อนุญาต HTTPS (443/tcp)"
# --force = ไม่ถามยืนยัน (สคริปต์รันแบบ non-interactive)
ufw --force enable
info "เปิดใช้งาน UFW แล้ว"

# ─────────────────────────────────────────────────────────────
# 5) ติดตั้ง fail2ban + ตั้งค่า jail [sshd]
#    maxretry=5 bantime=3600 findtime=600
# ─────────────────────────────────────────────────────────────
log "ติดตั้ง fail2ban และตั้งค่า jail [sshd]"
apt-get install -y fail2ban

# เขียน config แยกที่ jail.local (ไม่แตะ jail.conf ที่ระบบจัดการเอง)
# Ubuntu 24.04 อ่าน log ผ่าน systemd journal จึงตั้ง backend = systemd
cat > /etc/fail2ban/jail.local <<'EOF'
[sshd]
enabled = true
backend = systemd
maxretry = 5
bantime = 3600
findtime = 600
EOF
info "เขียน /etc/fail2ban/jail.local แล้ว (maxretry=5, bantime=3600, findtime=600)"

# ─────────────────────────────────────────────────────────────
# 6) แก้ /etc/ssh/sshd_config: ปิด root login + password auth, เปิด pubkey
# ─────────────────────────────────────────────────────────────
log "ปรับความปลอดภัย SSH (ปิด root login + password, เปิด pubkey)"
SSHD_CONFIG="/etc/ssh/sshd_config"

# สำรองไฟล์เดิมไว้ก่อนแก้ (ครั้งแรกเท่านั้น)
if [[ ! -f "${SSHD_CONFIG}.bak" ]]; then
  cp "${SSHD_CONFIG}" "${SSHD_CONFIG}.bak"
  info "สำรอง sshd_config เดิมไว้ที่ ${SSHD_CONFIG}.bak"
fi

# ฟังก์ชันตั้งค่า directive: แทนที่ทั้งบรรทัดที่ comment/ไม่ comment หรือเพิ่มใหม่ถ้าไม่มี
set_sshd_option() {
  local key="$1" val="$2"
  if grep -qiE "^[[:space:]]*#?[[:space:]]*${key}\b" "${SSHD_CONFIG}"; then
    sed -i -E "s|^[[:space:]]*#?[[:space:]]*${key}\b.*|${key} ${val}|I" "${SSHD_CONFIG}"
  else
    echo "${key} ${val}" >> "${SSHD_CONFIG}"
  fi
  info "ตั้งค่า ${key} ${val}"
}

set_sshd_option "PermitRootLogin" "no"
set_sshd_option "PasswordAuthentication" "no"
set_sshd_option "PubkeyAuthentication" "yes"

# สำคัญ: Ubuntu cloud image มักมี drop-in ใน /etc/ssh/sshd_config.d/*.conf
# ที่ตั้ง PasswordAuthentication yes และถูกอ่าน "ก่อน" (ชนะค่าที่เราตั้งในไฟล์หลัก)
# จึงต้องปิดในไฟล์เหล่านั้นด้วย ไม่งั้น password login ยังเปิดอยู่
if compgen -G "/etc/ssh/sshd_config.d/*.conf" >/dev/null 2>&1; then
  sed -i -E 's|^[[:space:]]*PasswordAuthentication[[:space:]]+yes|PasswordAuthentication no|I' \
    /etc/ssh/sshd_config.d/*.conf
  info "ปิด PasswordAuthentication ใน drop-in ของ sshd_config.d/ แล้ว"
fi

# ตรวจ syntax ก่อน restart — ถ้าพังห้าม restart (กันล็อกตัวเอง)
log "ตรวจสอบ sshd_config ด้วย 'sshd -t'"
if ! sshd -t; then
  err "sshd_config ไม่ผ่านการตรวจสอบ — ยกเลิกการ restart เพื่อกันล็อกตัวเอง"
  err "แก้ไขไฟล์ให้ถูก หรือกู้จาก ${SSHD_CONFIG}.bak แล้วรันใหม่"
  exit 1
fi
info "sshd_config ผ่านการตรวจสอบ"

# ─────────────────────────────────────────────────────────────
# 7) restart SSH + enable & start fail2ban
# ─────────────────────────────────────────────────────────────
log "restart SSH service และเปิดใช้งาน fail2ban"

# ชื่อ unit ของ SSH บน Ubuntu คือ 'ssh' (ไม่ใช่ 'sshd')
# ใช้ 'systemctl cat' เช็คว่ามี unit อยู่จริง — ห้ามใช้ 'list-unit-files | grep -q'
# เพราะ grep -q ปิด pipe เร็ว → systemctl โดน SIGPIPE → pipefail มองว่า fail → เลือกชื่อผิด
if systemctl cat ssh.service >/dev/null 2>&1; then
  SSH_SVC="ssh"
else
  SSH_SVC="sshd"
fi
systemctl restart "${SSH_SVC}"
info "restart ${SSH_SVC} แล้ว"

systemctl enable fail2ban
systemctl restart fail2ban   # restart เพื่อโหลด jail.local ที่เพิ่งเขียน
info "fail2ban enable (เริ่มตอน boot) + start แล้ว"

# ─────────────────────────────────────────────────────────────
# 8) ติดตั้ง Docker Engine + Compose plugin (จาก repo ทางการของ Docker)
#    ใช้ pull image จาก ghcr.io มารันบน VPS
# ─────────────────────────────────────────────────────────────
log "ติดตั้ง Docker Engine + Compose plugin"
if command -v docker >/dev/null 2>&1; then
  info "Docker ติดตั้งอยู่แล้ว — ข้ามการติดตั้ง"
else
  # แพ็กเกจที่ต้องมีก่อนเพิ่ม repo
  apt-get install -y ca-certificates curl gnupg

  # เพิ่ม GPG key ทางการของ Docker
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc

  # เพิ่ม apt repository ตาม codename ของ Ubuntu (เช่น noble = 24.04)
  CODENAME="$(. /etc/os-release && echo "${VERSION_CODENAME}")"
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list

  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  info "ติดตั้ง Docker เรียบร้อย"
fi

# เพิ่ม deploy เข้ากลุ่ม docker เพื่อรัน docker ได้โดยไม่ต้อง sudo
# ⚠️ กลุ่ม docker = สิทธิ์เทียบเท่า root (mount / เข้าถึงทุกไฟล์ได้) — เพิ่มเฉพาะ user ที่ไว้ใจ
usermod -aG docker "${DEPLOY_USER}"
info "เพิ่ม '${DEPLOY_USER}' เข้ากลุ่ม docker แล้ว (ต้อง logout/login ใหม่จึงมีผล)"

# เปิดใช้งาน docker ให้ start อัตโนมัติตอน boot
systemctl enable --now docker
info "docker service enable + start แล้ว"

# ─────────────────────────────────────────────────────────────
# สรุปสถานะ
# ─────────────────────────────────────────────────────────────
echo -e "\n\033[1;34m===== เสร็จสิ้น! สรุปสถานะ =====\033[0m"
echo "• user      : ${DEPLOY_USER} (กลุ่ม sudo + docker, login ด้วย SSH key เท่านั้น)"
echo "• firewall  :"
ufw status verbose | sed 's/^/    /'
echo "• fail2ban  :"
fail2ban-client status sshd 2>/dev/null | sed 's/^/    /' || echo "    (fail2ban กำลังเริ่ม — เช็คภายหลังด้วย: fail2ban-client status sshd)"
echo "• docker    :"
docker --version 2>/dev/null | sed 's/^/    /' || echo "    (docker ไม่พร้อม)"
docker compose version 2>/dev/null | sed 's/^/    /' || true

echo -e "\n\033[1;33m⚠️  อย่าเพิ่งปิด session ปัจจุบัน!\033[0m"
echo "   เปิด terminal ใหม่แล้วทดสอบก่อนว่า login ได้จริง:"
echo "     ssh ${DEPLOY_USER}@<VPS_IP>"
echo "   ถ้าเข้าได้ค่อยปิด session เดิม (ตอนนี้ root login + password ถูกปิดแล้ว)"
