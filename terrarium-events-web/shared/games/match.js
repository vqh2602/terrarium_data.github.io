import { tr, locale } from '../i18n.js';
import { events, MATCH_ATTEMPTS_PER_ROUND, MATCH_TILE_COUNT, getMatchRoundCost } from '../config.js';
import { el, createItemArt, itemDisplayName, itemLabel, svgIcon } from '../ui.js';
import { fx } from '../fx.js';
import { sfx } from '../sfx.js';

export function createMatchGame({ root, runAction, getAssets, openClaimModal }) {
  let built = false;
  let animating = false;
  let prevRoundId = null;
  let els = {};

  function resolveTile(tileId) {
    if (!tileId) return { rewardId: null, quantity: 0 };
    const spec = events.match.tileRewards?.[tileId];
    if (spec) return spec;
    return { rewardId: tileId, quantity: events.match.rewardQuantities?.[tileId] ?? 1 };
  }

  function build() {
    built = true;
    root.replaceChildren();
    const wrap = el('div', undefined, 'match-stage');

    const hud = el('div', undefined, 'stage-hud');
    const pipsWrap = el('div', undefined, 'attempt-pips');
    const pips = Array.from({ length: MATCH_ATTEMPTS_PER_ROUND }, () => {
      const p = el('span', '🍀', 'attempt-pip');
      pipsWrap.appendChild(p);
      return p;
    });
    const statusPill = el('span', '', 'hud-pill');
    const costPill = el('span', '', 'hud-pill hud-pill--accent');
    const balancePill = el('span', '', 'hud-pill');
    balancePill.hidden = true;
    hud.append(pipsWrap, statusPill, costPill, balancePill);

    const tray = el('div', undefined, 'match-tray');
    const board = el('div', undefined, 'match-board');
    const cards = [];

    for (let i = 0; i < MATCH_TILE_COUNT; i++) {
      const card = el('button', undefined, 'leaf-card');
      card.type = 'button';
      card.style.setProperty('--idx', String(i));
      const inner = el('span', undefined, 'leaf-card-inner');
      const front = el('span', undefined, 'leaf-card-front');
      front.appendChild(svgIcon('card-leaf'));

      const back = el('span', undefined, 'leaf-card-back');
      inner.append(front, back);
      card.appendChild(inner);
      card.onclick = () => onTileTap(i);
      board.appendChild(card);
      cards.push({ card, back });
    }

    const startOverlay = el('div', undefined, 'match-start-overlay');
    const startCard = el('div', undefined, 'match-start-card');
    startCard.append(
      el('div', tr('16 ô lá bí ẩn (4×4) · Tìm 1 cặp giống nhau'), 'match-start-sub'),
    );
    const startBtn = el('button', undefined, 'btn btn-arcade');
    startBtn.type = 'button';
    startBtn.innerHTML = `<span class="btn-shine"></span><span class="btn-label">${tr('BẮT ĐẦU LẬT LÁ')}</span>`;
    startBtn.onclick = () => onStartRound();
    startCard.appendChild(startBtn);
    startOverlay.appendChild(startCard);

    tray.append(board, startOverlay);

    const hint = el('div', '', 'match-hint');
    const playAgainBtn = el('button', undefined, 'btn btn-arcade');
    playAgainBtn.type = 'button';
    playAgainBtn.innerHTML = `<span class="btn-shine"></span><span class="btn-label">${tr('CHƠI TIẾP')}</span>`;
    playAgainBtn.hidden = true;
    playAgainBtn.onclick = () => onStartRound();

    const legend = el('div', undefined, 'slot-legend');
    legend.appendChild(el('span', tr('Phần thưởng có thể trúng:'), 'legend-title'));
    const legendList = el('div', undefined, 'legend-items');
    legend.appendChild(legendList);

    wrap.append(hud, tray, hint, playAgainBtn, legend);
    root.appendChild(wrap);

    els = { wrap, pips, statusPill, costPill, balancePill, tray, board, cards, startOverlay, startBtn, hint, playAgainBtn, legendList };
  }

  function renderLegend(assets) {
    if (!els.legendList) return;
    const pairs = events.match.tilePairs || events.match.rewardIds;
    els.legendList.replaceChildren();
    for (const tileId of pairs) {
      const { rewardId, quantity } = resolveTile(tileId);
      const chip = el('div', undefined, 'legend-chip');
      chip.append(
        createItemArt(rewardId, assets, { size: 'xs' }),
        el('span', `2× ${itemLabel(rewardId, assets, quantity)}`)
      );
      els.legendList.appendChild(chip);
    }
  }

  async function onStartRound() {
    if (animating) return;
    if (els.startOverlay && !els.startOverlay.classList.contains('is-hidden') && els.startBtn.disabled) return;
    if (!els.playAgainBtn.hidden && els.playAgainBtn.disabled) return;
    animating = true;
    sfx.tap();
    let res = null;
    try {
      res = await runAction('startRound', {}, '');
    } finally {
      animating = false;
    }
    if (res?.round) {
      els.cards.forEach(({ card }, idx) => {
        card.classList.remove('is-dealing');
        void card.offsetWidth;
        card.style.setProperty('--deal-delay', `${idx * 40}ms`);
        card.classList.add('is-dealing');
      });
      fx.burstElement(els.board, { count: 18, spread: 6, colors: ['#cbfa8a', '#7ef2c8'] });
    }
  }

  async function onTileTap(index) {
    if (animating) return;
    const cardObj = els.cards[index];
    if (!cardObj || cardObj.card.disabled) return;
    const roundId = prevRoundId;
    if (!roundId) return;

    animating = true;
    sfx.flip();
    let res = null;
    try {
      res = await runAction('revealTile', { index, roundId }, '');
    } finally {
      animating = false;
    }
    if (!res?.round) return;

    const r = res.round;
    const revealedItem = r.revealed[index];
    fx.burstElement(cardObj.card, {
      count: revealedItem === null ? 8 : 14,
      spread: 4.5,
      colors: revealedItem === null ? ['#a7b89c', '#d9e8d3'] : ['#cbfa8a', '#ffdc89']
    });

    if (r.open.length === 2) {
      const [aIdx, bIdx] = r.open;
      const a = r.revealed[aIdx];
      const b = r.revealed[bIdx];
      if (a && a === b && r.ended) {
        sfx.match();
        fx.burstElement(els.cards[aIdx].card, { count: 22, spread: 7 });
        fx.burstElement(els.cards[bIdx].card, { count: 22, spread: 7 });
        fx.celebrate();
        fx.floatText(els.cards[bIdx].card, tr('KHỚP CẶP!'), 'gold');
        const pending = res.pending?.find(p => p.eventId === 'match');
        if (pending) {
          setTimeout(() => openClaimModal?.(pending), 480);
        }
      } else {
        sfx.mismatch();
        [aIdx, bIdx].forEach(idx => {
          const c = els.cards[idx].card;
          c.classList.remove('is-mismatch');
          void c.offsetWidth;
          c.classList.add('is-mismatch');
        });
      }
    }
  }

  function update(state, assets, busy) {
    if (!built) build();
    renderLegend(assets);

    const r = state.matchAvailable ? null : state.round;
    const isNewRound = (r?.id || null) !== prevRoundId;
    prevRoundId = r?.id || null;
    const attempts = r ? r.attempts : state.matchAvailable ? MATCH_ATTEMPTS_PER_ROUND : 0;
    const level = state.level ?? 1;
    const cost = state.matchOxygenCost ?? getMatchRoundCost(level);
    const hasBalance = typeof state.oxygenBalance === 'number';
    const canAfford = !hasBalance || state.oxygenBalance >= cost;

    els.pips.forEach((p, i) => {
      p.classList.toggle('is-active', i < attempts);
    });
    els.costPill.textContent = tr`Lv.${level} · ${cost.toLocaleString(locale)} O₂/lượt`;
    if (hasBalance) {
      els.balancePill.hidden = false;
      els.balancePill.textContent = tr`Oxygen: ${state.oxygenBalance.toLocaleString(locale)}`;
    } else {
      els.balancePill.hidden = true;
    }

    if (!r) {
      const canStart = state.matchAvailable || canAfford;
      els.startOverlay.classList.toggle('is-hidden', false);
      els.playAgainBtn.hidden = true;
      els.startBtn.disabled = busy || !canStart;
      els.startBtn.querySelector('.btn-label').textContent = state.matchAvailable
        ? tr('BẮT ĐẦU LẬT LÁ (MIỄN PHÍ)')
        : canAfford
          ? tr`CHƠI TIẾP (${cost.toLocaleString(locale)} O₂)`
          : tr`THIẾU OXYGEN (${cost.toLocaleString(locale)} O₂)`;
      els.statusPill.textContent = state.matchAvailable
        ? tr`${MATCH_ATTEMPTS_PER_ROUND} cặp thử · 1 lượt miễn phí/ngày`
        : tr('Hết lượt miễn phí');
      els.hint.textContent = state.matchAvailable
        ? tr('Nhấn Bắt đầu để trải 16 thẻ lá bí ẩn (tối đa 2 cặp / 4 ô).')
        : canAfford
          ? tr`Hết lượt miễn phí · Dùng ${cost.toLocaleString(locale)} O₂ để chơi lượt mới.`
          : tr`Cần ${cost.toLocaleString(locale)} O₂ để chơi tiếp (Lv.${level}).`;
    } else {
      els.startOverlay.classList.add('is-hidden');
      if (r.ended) {
        const won = r.open.length === 2 && r.revealed[r.open[0]] && r.revealed[r.open[0]] === r.revealed[r.open[1]];
        const wonTile = won ? resolveTile(r.revealed[r.open[0]]) : null;
        els.statusPill.textContent = won ? tr('Tìm thấy cặp quà!') : tr('Hết lượt thử');
        els.hint.textContent = won
          ? tr`Tuyệt vời! Bạn đã ghép được cặp ${itemLabel(wonTile.rewardId, assets, wonTile.quantity)}.`
          : tr`Đã dùng hết ${MATCH_ATTEMPTS_PER_ROUND} lần thử cặp (4 ô).`;
        els.playAgainBtn.hidden = false;
        els.playAgainBtn.disabled = busy || !canAfford;
        els.playAgainBtn.querySelector('.btn-label').textContent = canAfford
          ? tr`CHƠI TIẾP (${cost.toLocaleString(locale)} O₂)`
          : tr`THIẾU OXYGEN (${cost.toLocaleString(locale)} O₂)`;
      } else if (r.open.length === 1) {
        els.playAgainBtn.hidden = true;
        els.statusPill.textContent = tr`Còn ${r.attempts} cặp thử`;
        els.hint.textContent = tr('Chọn thêm 1 lá khác để ghép cặp giống nhau!');
      } else if (r.open.length === 2) {
        els.playAgainBtn.hidden = true;
        els.statusPill.textContent = tr`Còn ${r.attempts} cặp thử`;
        els.hint.textContent = tr('Chưa khớp! Chọn 1 lá mới để thử cặp tiếp theo.');
      } else {
        els.playAgainBtn.hidden = true;
        els.statusPill.textContent = tr`Còn ${r.attempts} cặp thử`;
        els.hint.textContent = tr('Chạm vào 1 lá bất kỳ để lật mở.');
      }
    }

    const openSet = new Set(r?.open || []);
    const isWinPair = Boolean(
      r?.ended &&
      r.open.length === 2 &&
      r.revealed[r.open[0]] &&
      r.revealed[r.open[0]] === r.revealed[r.open[1]]
    );

    els.cards.forEach(({ card, back }, i) => {
      const open = openSet.has(i);
      const val = r?.revealed?.[i];
      card.classList.toggle('is-open', open);
      card.classList.toggle('is-matched', open && isWinPair);
      if (!open) card.classList.remove('is-mismatch');

      card.disabled = busy || !r || r.ended || open;
      const tileInfo = resolveTile(val);
      card.setAttribute(
        'aria-label',
        open ? tr`Ô ${i + 1}: ${tileInfo.rewardId ? itemLabel(tileInfo.rewardId, assets, tileInfo.quantity) : tr('lá trống')}` : tr`Lật ô ${i + 1}`
      );

      if (open) {
        const key = val === null ? '__null__' : String(val);
        if (back.dataset.rendered !== key) {
          back.dataset.rendered = key;
          const caption = !tileInfo.rewardId
            ? tr('Lá trống')
            : tileInfo.quantity > 1
              ? itemLabel(tileInfo.rewardId, assets, tileInfo.quantity)
              : itemDisplayName(tileInfo.rewardId, assets);
          back.replaceChildren(
            createItemArt(tileInfo.rewardId, assets, { size: 'md' }),
            el('span', caption, 'tile-caption')
          );
        }
      } else if (back.dataset.rendered && (isNewRound || !r)) {
        delete back.dataset.rendered;
        back.replaceChildren();
      }
    });
  }

  return { update, isAnimating: () => false };
}
