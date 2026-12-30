// 3. Puzzle Modals — Keypad Entry, Color Breaker Panel, Relic Altar, Story Note Reader, Journal (Notes & Clues)
import { BREAKER_COLORS, SYMBOL_DEFS } from '../engine/constants.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class PuzzleModals {
  constructor(modalRoot, callbacks = {}) {
    this.root = modalRoot;
    this.cb = callbacks;
    this.activeModal = null; // 'keypad' | 'color_breaker' | 'relic_altar' | 'note' | 'journal' | null
    this.currentKeypadPuzzle = null;
    this.currentBreakerPuzzle = null;
    this.currentAltarPuzzle = null;
    this.heldRelics = [];
    this.selectedRelicSymbolId = null;
    this.keypadCode = '';
    this.journalTab = 'notes';

    this._buildDOM();
    this._onKeyDown = (e) => this._handleKeyDown(e);
    window.addEventListener('keydown', this._onKeyDown);
  }

  _buildDOM() {
    // 1. Keypad Modal
    this.keypadBackdrop = document.createElement('div');
    this.keypadBackdrop.className = 'modal-backdrop hidden';
    this.keypadBackdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title" id="keypad-title">Bàn Phím Mật Mã</div>
          <button type="button" class="btn btn-ghost btn-sm" id="keypad-close-btn">Đóng [ESC]</button>
        </div>
        <div class="keypad-display" id="keypad-display">----</div>
        <div class="keypad-grid" id="keypad-grid">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="keypad-btn" data-digit="${n}">${n}</button>`).join('')}
          <button type="button" class="keypad-btn" data-action="clear" style="font-size:14px;color:#ff9ba4;">Xóa</button>
          <button type="button" class="keypad-btn" data-digit="0">0</button>
          <button type="button" class="keypad-btn" data-action="submit" style="font-size:14px;color:#5ee4c7;">Nhập</button>
        </div>
        <div class="status-msg" id="keypad-msg" style="text-align:center;"></div>
        <div class="keypad-clues-strip" id="keypad-clues-strip">
          Gợi ý: Tìm các tờ giấy mật mã dán trên tường các phòng xung quanh.
        </div>
      </div>
    `;

    // 1b. Color Breaker Modal (Chapter 2+ Electrical Color Switch Panel)
    this.breakerBackdrop = document.createElement('div');
    this.breakerBackdrop.className = 'modal-backdrop hidden';
    this.breakerBackdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title" id="breaker-title">Bảng Công Tắc Điện Theo Màu</div>
          <button type="button" class="btn btn-ghost btn-sm" id="breaker-close-btn">Đóng [ESC]</button>
        </div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">
          Gạt đúng thứ tự 4 công tắc màu theo sơ đồ vẽ trên bảng trắng (sai thứ tự sẽ chập điện phát tiếng ồn!).
        </div>
        <div class="breaker-led-bar" id="breaker-led-bar"></div>
        <div class="breaker-grid" id="breaker-grid"></div>
        <div class="status-msg" id="breaker-msg" style="text-align:center;"></div>
        <div class="keypad-clues-strip" id="breaker-clues-strip">
          Gợi ý: Tìm bảng trắng vẽ sơ đồ thứ tự màu điện trong các phòng lân cận.
        </div>
      </div>
    `;

    // 1c. Relic Altar Modal (Chapter 5 Ancient Stone Altar)
    this.altarBackdrop = document.createElement('div');
    this.altarBackdrop.className = 'modal-backdrop hidden';
    this.altarBackdrop.innerHTML = `
      <div class="modal-card wide" style="max-width:560px;">
        <div class="modal-header">
          <div class="modal-title" id="altar-title">Bệ Thờ Cổ Vật Rừng Sương</div>
          <button type="button" class="btn btn-ghost btn-sm" id="altar-close-btn">Đóng [ESC]</button>
        </div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">
          Chọn Mảnh Cổ Vật bạn đang mang theo, sau đó nhấn vào ô ký hiệu khắc đá tương ứng trên bệ thờ để khai ấn.
        </div>
        <div class="altar-relics-tray">
          <div style="font-size:11px;font-weight:700;color:var(--accent-mist);text-transform:uppercase;letter-spacing:0.08em;">Cổ Vật Bạn Đang Mang</div>
          <div class="altar-relics-list" id="altar-relics-list"></div>
        </div>
        <div class="altar-slots-grid" id="altar-slots-grid"></div>
        <div class="status-msg" id="altar-msg" style="text-align:center;"></div>
      </div>
    `;

    // 2. Note Reader Modal
    this.noteBackdrop = document.createElement('div');
    this.noteBackdrop.className = 'modal-backdrop hidden';
    this.noteBackdrop.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div class="modal-title">Ghi Chú Tìm Được</div>
          <button type="button" class="btn btn-ghost btn-sm" id="note-close-btn">Đóng [ESC]</button>
        </div>
        <div class="note-paper">
          <h3 id="note-title"></h3>
          <div class="note-author" id="note-author"></div>
          <div class="note-body" id="note-body"></div>
        </div>
        <div style="margin-top:14px;text-align:right;">
          <button type="button" class="btn btn-primary" id="note-ok-btn">Cất Vào Nhật Ký</button>
        </div>
      </div>
    `;

    // 3. Journal Modal
    this.journalBackdrop = document.createElement('div');
    this.journalBackdrop.className = 'modal-backdrop hidden';
    this.journalBackdrop.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div class="modal-title">📓 Sổ Tay Manh Mối — Dự Án Sương Lặng</div>
          <button type="button" class="btn btn-ghost btn-sm" id="journal-close-btn">Đóng [J / Tab / ESC]</button>
        </div>
        <div class="tabs-bar">
          <button type="button" class="tab-btn active" id="journal-tab-notes">Hồ Sơ &amp; Tài Liệu Đã Nhặt</button>
          <button type="button" class="tab-btn" id="journal-tab-clues">Manh Mối &amp; Vật Phẩm</button>
        </div>
        <div class="journal-scroll" id="journal-content"></div>
      </div>
    `;

    this.root.appendChild(this.keypadBackdrop);
    this.root.appendChild(this.breakerBackdrop);
    this.root.appendChild(this.altarBackdrop);
    this.root.appendChild(this.noteBackdrop);
    this.root.appendChild(this.journalBackdrop);

    // Relic Altar events
    this.altarTitle = this.altarBackdrop.querySelector('#altar-title');
    this.altarRelicsList = this.altarBackdrop.querySelector('#altar-relics-list');
    this.altarSlotsGrid = this.altarBackdrop.querySelector('#altar-slots-grid');
    this.altarMsg = this.altarBackdrop.querySelector('#altar-msg');
    this.altarBackdrop.querySelector('#altar-close-btn').addEventListener('click', () => this.closeAll());

    this.altarRelicsList.addEventListener('click', (e) => {
      const chip = e.target.closest('button[data-relic-symbol]');
      if (!chip) return;
      this.selectedRelicSymbolId = chip.dataset.relicSymbol;
      this._renderRelicAltar();
    });

    this.altarSlotsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-slot-symbol]');
      if (!btn || btn.disabled || !this.currentAltarPuzzle) return;
      const slotSymbolId = btn.dataset.slotSymbol;
      if (!this.selectedRelicSymbolId) {
        this.altarMsg.textContent = 'Bạn chưa chọn (hoặc chưa nhặt) Mảnh Cổ Vật nào! Hãy tìm các cổ vật phát sáng mờ trong nhà cổ và khu rừng.';
        this.altarMsg.className = 'status-msg err';
        return;
      }
      if (this.cb.onPlaceRelic) {
        this.cb.onPlaceRelic(this.currentAltarPuzzle.id, slotSymbolId, this.selectedRelicSymbolId);
      }
    });

    // Color Breaker events
    this.breakerTitle = this.breakerBackdrop.querySelector('#breaker-title');
    this.breakerLedBar = this.breakerBackdrop.querySelector('#breaker-led-bar');
    this.breakerGrid = this.breakerBackdrop.querySelector('#breaker-grid');
    this.breakerMsg = this.breakerBackdrop.querySelector('#breaker-msg');
    this.breakerClues = this.breakerBackdrop.querySelector('#breaker-clues-strip');
    this.breakerBackdrop.querySelector('#breaker-close-btn').addEventListener('click', () => this.closeAll());
    this.breakerGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-color-id]');
      if (!btn || btn.disabled || !this.currentBreakerPuzzle) return;
      const colorId = btn.dataset.colorId;
      if (this.cb.onToggleColorBreaker) {
        this.cb.onToggleColorBreaker(this.currentBreakerPuzzle.id, colorId);
      }
    });

    // Keypad events
    this.keypadTitle = this.keypadBackdrop.querySelector('#keypad-title');
    this.keypadDisplay = this.keypadBackdrop.querySelector('#keypad-display');
    this.keypadMsg = this.keypadBackdrop.querySelector('#keypad-msg');
    this.keypadClues = this.keypadBackdrop.querySelector('#keypad-clues-strip');

    this.keypadBackdrop.querySelector('#keypad-close-btn').addEventListener('click', () => this.closeAll());
    this.keypadBackdrop.querySelector('#keypad-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const digit = btn.dataset.digit;
      const action = btn.dataset.action;
      if (digit !== undefined) {
        this._pushDigit(digit);
      } else if (action === 'clear') {
        this.keypadCode = this.keypadCode.slice(0, -1);
        this._renderKeypadDisplay();
      } else if (action === 'submit') {
        this._submitKeypad();
      }
    });

    // Note events
    this.noteTitle = this.noteBackdrop.querySelector('#note-title');
    this.noteAuthor = this.noteBackdrop.querySelector('#note-author');
    this.noteBody = this.noteBackdrop.querySelector('#note-body');
    this.noteBackdrop.querySelector('#note-close-btn').addEventListener('click', () => this.closeAll());
    this.noteBackdrop.querySelector('#note-ok-btn').addEventListener('click', () => this.closeAll());

    // Journal events
    this.journalTabNotes = this.journalBackdrop.querySelector('#journal-tab-notes');
    this.journalTabClues = this.journalBackdrop.querySelector('#journal-tab-clues');
    this.journalContent = this.journalBackdrop.querySelector('#journal-content');
    this.journalBackdrop.querySelector('#journal-close-btn').addEventListener('click', () => this.closeAll());

    this.journalTabNotes.addEventListener('click', () => {
      this.journalTab = 'notes';
      this._renderJournal();
    });
    this.journalTabClues.addEventListener('click', () => {
      this.journalTab = 'clues';
      this._renderJournal();
    });
  }

  isOpen() {
    return this.activeModal !== null;
  }

  openKeypad(puzzle, discoveredClues = []) {
    this.closeAll(false);
    this.activeModal = 'keypad';
    this.currentKeypadPuzzle = puzzle;
    this.keypadCode = '';
    this.keypadTitle.textContent = puzzle?.title || 'Bàn Phím Mật Mã 4 Số';
    this.keypadMsg.textContent = '';
    this.keypadMsg.className = 'status-msg';
    this._renderKeypadDisplay();

    const digitClues = discoveredClues.filter((c) => c.kind === 'keypad_digit');
    if (digitClues.length > 0) {
      this.keypadClues.innerHTML = `<strong style="color:var(--accent-mist);">Chữ số đã tìm thấy:</strong> ${digitClues.map((c) => escapeHtml(c.text || c.shortLabel)).join(' • ')}`;
    } else {
      this.keypadClues.textContent = 'Gợi ý: Tìm các tờ giấy ghi số mật mã dán trên tường các phòng xung quanh.';
    }

    this.keypadBackdrop.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  setKeypadFeedback(message, success = false) {
    if (this.activeModal !== 'keypad') return;
    this.keypadMsg.textContent = message;
    this.keypadMsg.className = `status-msg ${success ? 'ok' : 'err'}`;
    if (success) {
      setTimeout(() => {
        if (this.activeModal === 'keypad') this.closeAll();
      }, 650);
    } else {
      this.keypadCode = '';
      this._renderKeypadDisplay();
    }
  }

  _pushDigit(d) {
    if (this.keypadCode.length >= 4) return;
    this.keypadCode += d;
    this.keypadMsg.textContent = '';
    this._renderKeypadDisplay();
    if (this.cb.onKeypadBeep) this.cb.onKeypadBeep();
  }

  _renderKeypadDisplay() {
    const padded = this.keypadCode.padEnd(4, '-');
    this.keypadDisplay.textContent = padded;
  }

  _submitKeypad() {
    if (this.keypadCode.length < 4) {
      this.keypadMsg.textContent = 'Vui lòng nhập đủ 4 chữ số!';
      this.keypadMsg.className = 'status-msg err';
      return;
    }
    if (this.cb.onSubmitKeypad && this.currentKeypadPuzzle) {
      this.cb.onSubmitKeypad(this.currentKeypadPuzzle.id, this.keypadCode);
    }
  }

  openColorBreaker(puzzle, discoveredClues = []) {
    this.closeAll(false);
    this.activeModal = 'color_breaker';
    this.currentBreakerPuzzle = puzzle;
    this.breakerTitle.textContent = puzzle?.title || 'Bảng Công Tắc Điện Theo Màu';
    this.breakerMsg.textContent = '';
    this.breakerMsg.className = 'status-msg';

    const diagramClues = discoveredClues.filter((c) => c.kind === 'color_diagram');
    if (diagramClues.length > 0) {
      this.breakerClues.innerHTML = `<strong style="color:var(--accent-mist);">Sơ đồ đã ghi nhận:</strong> ${diagramClues.map((c) => escapeHtml(c.shortLabel || c.text)).join(' • ')}`;
    } else {
      this.breakerClues.textContent = 'Gợi ý: Tìm bảng trắng vẽ sơ đồ thứ tự màu điện trong các phòng xung quanh.';
    }

    this._renderColorBreaker();
    this.breakerBackdrop.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  updateColorBreaker(puzzle, feedbackMsg = null, isSuccess = false) {
    if (this.activeModal !== 'color_breaker') return;
    if (puzzle && this.currentBreakerPuzzle && puzzle.id === this.currentBreakerPuzzle.id) {
      this.currentBreakerPuzzle = puzzle;
      this._renderColorBreaker();
    }
    if (feedbackMsg) {
      this.breakerMsg.textContent = feedbackMsg;
      this.breakerMsg.className = `status-msg ${isSuccess ? 'ok' : 'err'}`;
    }
    if (puzzle?.solved) {
      setTimeout(() => {
        if (this.activeModal === 'color_breaker') this.closeAll();
      }, 650);
    }
  }

  _renderColorBreaker() {
    const puzzle = this.currentBreakerPuzzle;
    if (!puzzle) return;
    const progress = Array.isArray(puzzle.data?.currentProgress) ? puzzle.data.currentProgress : [];
    const total = Array.isArray(puzzle.data?.sequence) ? puzzle.data.sequence.length : 4;
    const colorMap = new Map(BREAKER_COLORS.map((c) => [c.id, c]));

    // Progress LEDs
    let ledsHtml = '';
    for (let i = 0; i < total; i++) {
      const colId = progress[i];
      const def = colId ? colorMap.get(colId) : null;
      const style = def
        ? `background:${def.hex};box-shadow:0 0 12px ${def.hex};border-color:#fff;`
        : '';
      ledsHtml += `<div class="breaker-led" style="${style}"></div>`;
    }
    this.breakerLedBar.innerHTML = ledsHtml;

    // 4 colored switches
    this.breakerGrid.innerHTML = BREAKER_COLORS.map((c, idx) => {
      const isOn = progress.includes(c.id) || Boolean(puzzle.solved);
      return `
        <button type="button" class="breaker-switch-btn${isOn ? ' active' : ''}" data-color-id="${c.id}" ${isOn ? 'disabled' : ''}>
          <span style="display:flex;align-items:center;gap:10px;">
            <span class="breaker-swatch" style="background:${c.hex};"></span>
            <span>[${idx + 1}] ${escapeHtml(c.name)}</span>
          </span>
          <span class="breaker-state-pill">${isOn ? 'ĐÃ BẬT' : 'TẮT'}</span>
        </button>
      `;
    }).join('');
  }

  openRelicAltar(puzzle, heldRelics = []) {
    this.closeAll(false);
    this.activeModal = 'relic_altar';
    this.currentAltarPuzzle = puzzle;
    this.heldRelics = Array.isArray(heldRelics) ? heldRelics : [];
    this.selectedRelicSymbolId = this.heldRelics[0]?.symbolId || null;
    this.altarTitle.textContent = puzzle?.title || 'Bệ Thờ Cổ Vật Rừng Sương';
    this.altarMsg.textContent = '';
    this.altarMsg.className = 'status-msg';
    this._renderRelicAltar();
    this.altarBackdrop.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  updateRelicAltar(puzzle, heldRelics = null, feedbackMsg = null, isSuccess = false) {
    if (this.activeModal !== 'relic_altar') return;
    if (puzzle && this.currentAltarPuzzle && puzzle.id === this.currentAltarPuzzle.id) {
      this.currentAltarPuzzle = puzzle;
    }
    if (Array.isArray(heldRelics)) {
      this.heldRelics = heldRelics;
      if (!this.heldRelics.some((r) => r.symbolId === this.selectedRelicSymbolId)) {
        this.selectedRelicSymbolId = this.heldRelics[0]?.symbolId || null;
      }
    }
    this._renderRelicAltar();
    if (feedbackMsg) {
      this.altarMsg.textContent = feedbackMsg;
      this.altarMsg.className = `status-msg ${isSuccess ? 'ok' : 'err'}`;
    }
    if (this.currentAltarPuzzle?.solved) {
      setTimeout(() => {
        if (this.activeModal === 'relic_altar') this.closeAll();
      }, 700);
    }
  }

  _renderRelicAltar() {
    const puzzle = this.currentAltarPuzzle;
    if (!puzzle) return;
    const symMap = new Map(SYMBOL_DEFS.map((s) => [s.id, s]));

    if (this.heldRelics.length === 0) {
      this.altarRelicsList.innerHTML =
        '<div style="font-size:12px;color:var(--text-muted);">Bạn chưa cầm Mảnh Cổ Vật nào. Hãy khám phá các gian nhà cổ và lối mòn rừng sương để tìm mảnh phát sáng mờ!</div>';
    } else {
      this.altarRelicsList.innerHTML = this.heldRelics.map((r) => {
        const def = symMap.get(r.symbolId);
        const sel = r.symbolId === this.selectedRelicSymbolId;
        return `
          <button type="button" class="altar-relic-chip${sel ? ' selected' : ''}" data-relic-symbol="${escapeHtml(r.symbolId)}">
            <span style="color:${def?.color || '#f4c66c'};">${escapeHtml(def?.glyph || '✦')}</span>
            <span>${escapeHtml(r.label || def?.name || r.symbolId)}</span>
          </button>
        `;
      }).join('');
    }

    const slots = Array.isArray(puzzle.data?.slots) ? puzzle.data.slots : [];
    this.altarSlotsGrid.innerHTML = slots.map((slot) => {
      const def = symMap.get(slot.symbolId);
      const glyph = slot.glyph || def?.glyph || '✦';
      const color = def?.color || '#f4c66c';
      const placed = Boolean(slot.placed || puzzle.solved);
      return `
        <button type="button" class="altar-slot-card${placed ? ' placed' : ''}" data-slot-symbol="${escapeHtml(slot.symbolId)}" ${placed ? 'disabled' : ''}>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="altar-glyph" style="color:${placed ? '#ffd666' : color};border-color:${placed ? '#ffd666' : color};">${escapeHtml(glyph)}</div>
            <div>
              <div style="font-size:13px;font-weight:700;">Ô Ký Hiệu: ${escapeHtml(slot.symbolName || def?.name || slot.symbolId)}</div>
              <div style="font-size:11px;color:${placed ? '#ffd666' : 'var(--text-muted)'};">${placed ? 'Đã khai ấn cổ vật' : 'Nhấn để đặt cổ vật đang chọn'}</div>
            </div>
          </div>
          <span style="font-size:12px;font-weight:700;color:${placed ? '#58d68d' : 'var(--text-dim)'};">${placed ? '✓' : '○'}</span>
        </button>
      `;
    }).join('');
  }

  openNote(noteData) {
    this.closeAll(false);
    this.activeModal = 'note';
    this.noteTitle.textContent = noteData?.title || 'Ghi Chú Mờ Nhòe';
    this.noteAuthor.textContent = noteData?.author ? `Tác giả: ${noteData.author}` : 'Nguồn: Không rõ';
    this.noteBody.textContent = noteData?.body || '';
    this.noteBackdrop.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  openJournal(journalData) {
    this.closeAll(false);
    this.activeModal = 'journal';
    this._journalData = journalData || { notes: [], clues: [], puzzles: [], inventory: {} };
    this._renderJournal();
    this.journalBackdrop.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  _renderJournal() {
    const data = this._journalData || { notes: [], clues: [], puzzles: [], inventory: {} };
    this.journalTabNotes.classList.toggle('active', this.journalTab === 'notes');
    this.journalTabClues.classList.toggle('active', this.journalTab === 'clues');

    if (this.journalTab === 'notes') {
      const notes = data.notes || [];
      if (notes.length === 0) {
        this.journalContent.innerHTML = `
          <div style="padding:26px;text-align:center;color:var(--text-muted);font-size:13px;">
            Sổ Tay Manh Mối chưa có tài liệu nào.<br/>Hãy tìm các mẩu giấy &amp; hồ sơ mật phát sáng nhẹ trong các phòng để ghép nối bí mật "Dự Án Sương Lặng"!
          </div>
        `;
      } else {
        this.journalContent.innerHTML = notes.map((n) => {
          const tag = [n.code || 'TÀI LIỆU', n.chapter ? `CHƯƠNG ${n.chapter}` : '', n.level ? `MÀN ${n.level}` : '']
            .filter(Boolean)
            .join(' • ');
          return `
            <div class="note-paper" style="padding:14px;">
              <div style="font-size:11px;letter-spacing:0.1em;color:#d6b26e;font-weight:700;margin-bottom:4px;">${escapeHtml(tag)}</div>
              <h3 style="font-size:16px;">${escapeHtml(n.title)}</h3>
              <div class="note-author">${escapeHtml(n.author || 'Hồ sơ Dự Án Sương Lặng')}</div>
              <div class="note-body" style="font-size:13px;">${escapeHtml(n.body)}</div>
            </div>
          `;
        }).join('');
      }
    } else {
      const inv = data.inventory || {};
      const clues = data.clues || [];
      const puzzles = data.puzzles || [];

      const invHtml = `
        <div class="panel" style="padding:12px;">
          <div class="panel-title" style="margin-bottom:8px;font-size:12px;">Vật Phẩm Nhiệm Vụ Đang Mang</div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px;">
            <span>🔌 Cầu chì: <strong>${inv.fuses || 0}</strong></span>
            <span>💳 Thẻ từ: <strong>${(inv.keycards?.length || inv.keycards || 0)}</strong></span>
            <span>🗿 Cổ vật: <strong>${(inv.relics?.length || 0)}</strong></span>
            <span>🧪 Bình hồi thể lực: <strong>${inv.batteries || 0}</strong></span>
            <span>⚡ Nước tăng lực: <strong>${inv.energyDrinks || 0}</strong></span>
          </div>
        </div>
      `;

      const cluesHtml = `
        <div class="panel" style="padding:12px;">
          <div class="panel-title" style="margin-bottom:8px;font-size:12px;">Manh Mối Đã Phát Hiện (${clues.length})</div>
          ${clues.length === 0
            ? '<div style="font-size:12px;color:var(--text-muted);">Chưa ghi nhận manh mối nào. Hãy chiếu đèn pin vào tường để tìm ký hiệu ẩn hoặc xem bảng số trong các phòng!</div>'
            : clues.map((c) => `<div style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--border-subtle);">• ${escapeHtml(c.text || c.shortLabel)}</div>`).join('')
          }
        </div>
      `;

      const hintsHtml = `
        <div class="panel" style="padding:12px;">
          <div class="panel-title" style="margin-bottom:8px;font-size:12px;">Gợi Ý Câu Đố Màn Này</div>
          ${puzzles.map((p) => `
            <div style="font-size:12px;padding:6px 0;border-bottom:1px solid var(--border-subtle);color:${p.solved ? 'var(--text-dim)' : 'var(--text-main)'};">
              <strong>${p.solved ? '☑' : '☐'} ${escapeHtml(p.title)}:</strong> ${escapeHtml(p.hint || 'Kiểm tra các phòng lân cận.')}
            </div>
          `).join('')}
        </div>
      `;

      this.journalContent.innerHTML = invHtml + cluesHtml + hintsHtml;
    }
  }

  closeAll(notify = true) {
    const wasOpen = this.activeModal !== null;
    this.activeModal = null;
    this.currentKeypadPuzzle = null;
    this.currentBreakerPuzzle = null;
    this.currentAltarPuzzle = null;
    this.keypadBackdrop.classList.add('hidden');
    this.breakerBackdrop.classList.add('hidden');
    this.altarBackdrop.classList.add('hidden');
    this.noteBackdrop.classList.add('hidden');
    this.journalBackdrop.classList.add('hidden');
    if (notify && wasOpen && this.cb.onClose) {
      this.cb.onClose();
    }
  }

  _handleKeyDown(e) {
    if (!this.activeModal) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.closeAll();
      return;
    }

    if (this.activeModal === 'journal' && (e.key === 'Tab' || e.key.toLowerCase() === 'j')) {
      e.preventDefault();
      e.stopPropagation();
      this.closeAll();
      return;
    }

    if (this.activeModal === 'note' && (e.key.toLowerCase() === 'e' || e.key === 'Enter')) {
      e.preventDefault();
      e.stopPropagation();
      this.closeAll();
      return;
    }

    if (this.activeModal === 'keypad') {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        this._pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        this.keypadCode = this.keypadCode.slice(0, -1);
        this._renderKeypadDisplay();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this._submitKeypad();
      }
    } else if (this.activeModal === 'color_breaker' && this.currentBreakerPuzzle) {
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && BREAKER_COLORS[idx]) {
        e.preventDefault();
        const colorId = BREAKER_COLORS[idx].id;
        const progress = this.currentBreakerPuzzle.data?.currentProgress || [];
        if (!progress.includes(colorId) && !this.currentBreakerPuzzle.solved && this.cb.onToggleColorBreaker) {
          this.cb.onToggleColorBreaker(this.currentBreakerPuzzle.id, colorId);
        }
      }
    }
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
  }
}
