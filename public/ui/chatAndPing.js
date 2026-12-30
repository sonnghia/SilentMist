// 4. In-Game Chat & 3D Ping System
import * as THREE from 'three';
import { CHARACTERS } from '../engine/constants.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PING_LIFETIME_SEC = 8.0;

export class ChatAndPingUI {
  constructor(container, { onSendChat, onChatOpenChange } = {}) {
    this.container = container;
    this.onSendChat = onSendChat;
    this.onChatOpenChange = onChatOpenChange;
    this.chatOpen = false;
    this.scene = null;
    this.pings = []; // { id, senderName, color, worldPos: THREE.Vector3, createdAt, group, ring, pillar, el }
    this.idleTimer = null;
    this._projVec = new THREE.Vector3();

    this._buildDOM();
  }

  _buildDOM() {
    this.container.innerHTML = `
      <div class="ping-markers-layer" id="ping-markers-layer"></div>
      <div class="chat-container idle" id="chat-container">
        <div class="chat-log" id="chat-log"></div>
        <div class="chat-input-row hidden" id="chat-input-row">
          <input type="text" id="chat-input" maxlength="160" placeholder="Nhập tin nhắn cho đồng đội (Enter gửi, ESC hủy)..." />
          <button type="button" class="btn btn-primary btn-sm" id="chat-send-btn">Gửi</button>
        </div>
      </div>
    `;

    this.pingLayer = this.container.querySelector('#ping-markers-layer');
    this.chatWrap = this.container.querySelector('#chat-container');
    this.chatLog = this.container.querySelector('#chat-log');
    this.inputRow = this.container.querySelector('#chat-input-row');
    this.inputEl = this.container.querySelector('#chat-input');
    this.sendBtn = this.container.querySelector('#chat-send-btn');

    this.sendBtn.addEventListener('click', () => this._submitChat());
    this.inputEl.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        this._submitChat();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closeChat();
      }
    });
  }

  attachScene(scene) {
    this.clearPings();
    this.scene = scene;
  }

  show() {
    this.container.classList.remove('hidden');
  }

  hide() {
    this.closeChat(false);
    this.container.classList.add('hidden');
  }

  isChatOpen() {
    return this.chatOpen;
  }

  openChat() {
    if (this.chatOpen) return;
    this.chatOpen = true;
    this.chatWrap.classList.remove('idle');
    this.chatWrap.classList.add('open');
    this.inputRow.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    setTimeout(() => this.inputEl.focus(), 10);
    if (this.onChatOpenChange) this.onChatOpenChange(true);
  }

  closeChat(notify = true) {
    if (!this.chatOpen) return;
    this.chatOpen = false;
    this.inputEl.value = '';
    this.inputEl.blur();
    this.chatWrap.classList.remove('open');
    this.inputRow.classList.add('hidden');
    this._scheduleIdle();
    if (notify && this.onChatOpenChange) this.onChatOpenChange(false);
  }

  _submitChat() {
    const text = this.inputEl.value.trim();
    if (text && this.onSendChat) {
      this.onSendChat(text);
    }
    this.closeChat(true);
  }

  addMessage({ senderName, characterId, text, system = false }) {
    const div = document.createElement('div');
    if (system) {
      div.className = 'chat-msg system';
      div.textContent = `• ${text}`;
    } else {
      const ch = CHARACTERS[characterId];
      const color = ch?.accentColor || '#5ee4c7';
      div.className = 'chat-msg';
      div.innerHTML = `<span class="chat-sender" style="color:${color};">[${escapeHtml(senderName || 'Đồng đội')}]</span><span>${escapeHtml(text)}</span>`;
    }

    this.chatLog.appendChild(div);
    while (this.chatLog.children.length > 35) {
      this.chatLog.removeChild(this.chatLog.firstChild);
    }
    this.chatLog.scrollTop = this.chatLog.scrollHeight;
    this.chatWrap.classList.remove('idle');
    this._scheduleIdle();
  }

  clearMessages() {
    this.chatLog.innerHTML = '';
  }

  _scheduleIdle() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.chatOpen) return;
    this.idleTimer = setTimeout(() => {
      if (!this.chatOpen) this.chatWrap.classList.add('idle');
    }, 6000);
  }

  // 3D Ping: Glowing vertical beacon + ground ring + screen-space marker
  addPing({ senderName, characterId, position, label }) {
    if (!position) return;
    const ch = CHARACTERS[characterId];
    const hexColor = ch?.accentColor || '#5ee4c7';
    const threeColor = new THREE.Color(hexColor).lerp(new THREE.Color(0x78fff0), 0.45);
    const worldPos = new THREE.Vector3(position.x, position.y ?? 0.05, position.z);

    let group = null;
    let ring = null;
    let pillar = null;

    if (this.scene) {
      group = new THREE.Group();
      group.position.copy(worldPos);

      const pillarGeo = new THREE.CylinderGeometry(0.06, 0.14, 3.2, 12, 1, true);
      const pillarMat = new THREE.MeshBasicMaterial({
        color: threeColor,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 1.6;
      group.add(pillar);

      const ringGeo = new THREE.RingGeometry(0.22, 0.34, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: threeColor,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      group.add(ring);

      const coreGeo = new THREE.OctahedronGeometry(0.14, 0);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.1;
      core.name = 'pingCore';
      group.add(core);

      this.scene.add(group);
    }

    const el = document.createElement('div');
    el.className = 'ping-screen-marker';
    el.style.borderColor = hexColor;
    el.textContent = `📍 ${senderName || 'Đồng đội'}${label ? ` (${label})` : ''}`;
    this.pingLayer.appendChild(el);

    this.pings.push({
      senderName: senderName || 'Đồng đội',
      label: label || '',
      worldPos,
      age: 0,
      group,
      ring,
      pillar,
      el,
    });

    // Cap simultaneous pings to avoid clutter
    while (this.pings.length > 8) {
      this._removePingAt(0);
    }
  }

  _removePingAt(index) {
    const p = this.pings[index];
    if (!p) return;
    if (p.group && this.scene) {
      this.scene.remove(p.group);
      p.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    if (p.el && p.el.parentNode) {
      p.el.parentNode.removeChild(p.el);
    }
    this.pings.splice(index, 1);
  }

  clearPings() {
    while (this.pings.length > 0) {
      this._removePingAt(0);
    }
  }

  update(dt, camera, viewportW, viewportH) {
    if (this.pings.length === 0) return;

    for (let i = this.pings.length - 1; i >= 0; i--) {
      const p = this.pings[i];
      p.age += dt;
      if (p.age >= PING_LIFETIME_SEC) {
        this._removePingAt(i);
        continue;
      }

      const lifeRatio = 1 - p.age / PING_LIFETIME_SEC;
      const pulse = (p.age * 1.4) % 1;

      if (p.group) {
        if (p.ring) {
          const s = 0.7 + pulse * 2.2;
          p.ring.scale.set(s, s, 1);
          p.ring.material.opacity = (1 - pulse) * 0.75 * lifeRatio;
        }
        if (p.pillar) {
          p.pillar.material.opacity = 0.4 * lifeRatio;
        }
        const core = p.group.getObjectByName('pingCore');
        if (core) {
          core.rotation.y += dt * 2.8;
          core.position.y = 1.05 + Math.sin(p.age * 4) * 0.14;
        }
      }

      if (camera && p.el) {
        this._projVec.copy(p.worldPos);
        this._projVec.y += 1.35;
        const dist = camera.position.distanceTo(p.worldPos);
        this._projVec.project(camera);

        let sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
        let sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;

        // If behind camera, push to screen edge
        if (this._projVec.z > 1) {
          sx = viewportW - sx;
          sy = viewportH - 36;
        }

        const marginX = 76;
        const marginY = 44;
        sx = Math.max(marginX, Math.min(viewportW - marginX, sx));
        sy = Math.max(marginY, Math.min(viewportH - marginY, sy));

        p.el.style.left = `${sx.toFixed(1)}px`;
        p.el.style.top = `${sy.toFixed(1)}px`;
        p.el.style.opacity = String(Math.min(1, lifeRatio * 2.2));
        p.el.textContent = `📍 ${p.senderName} • ${Math.round(dist)}m`;
      }
    }
  }
}
