import { tr } from './i18n.js';
export const SLOT_FREE_SPINS_PER_DAY = 1;
export const MATCH_FREE_ROUNDS_PER_DAY = 1;
export const MATCH_ATTEMPTS_PER_ROUND = 2;
export const MATCH_TILE_COUNT = 16;
export const SLOT_BASE_OXYGEN_COST = 500;
export const SLOT_SCALE_START_LEVEL = 10;
export const SLOT_LEVEL_MULTIPLIER = 1.08;

export function getLevelScaledOxygenCost(level = 1) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  if (lv <= SLOT_SCALE_START_LEVEL) return SLOT_BASE_OXYGEN_COST;
  return Math.round((SLOT_BASE_OXYGEN_COST * Math.pow(SLOT_LEVEL_MULTIPLIER, lv - SLOT_SCALE_START_LEVEL)) / 10) * 10;
}

export const getSlotSpinCost = getLevelScaledOxygenCost;
export const getMatchRoundCost = getLevelScaledOxygenCost;

export const events = {
  slot: {
    campaignId: 'slot-2026-12',
    title: tr('Vườn may mắn 777'),
    subtitle: tr('Quay số nhận quà hiếm'),
    badge: tr('1 lượt miễn phí/ngày'),
    theme: 'gold',
    icon: '🎰',
    description: tr('Ba biểu tượng giống nhau, một món quà bất ngờ.'),
    rule: tr('1 lượt quay miễn phí mỗi ngày. Sau khi hết lượt miễn phí, có thể dùng Oxygen để quay tiếp: Lv.1–10 tốn 500 Oxygen/lần; từ Lv.11 trở đi chi phí tăng theo cấp số nhân theo level tài khoản. Ba ô giống nhau sẽ nhận quà; kết quả khác chưa trúng.'),
    rewardIds: ['plant30', 'pot30', 'oxygen'],
    rewardQuantities: { plant30: 1, pot30: 1, oxygen: 5000 }
  },
  match: {
    campaignId: 'match-2026-12',
    title: tr('Lật lá tìm quà'),
    subtitle: tr('Ghép cặp lá bí ẩn'),
    badge: tr('1 lượt miễn phí/ngày'),
    theme: 'emerald',
    icon: '🍃',
    description: tr('Chỉ cần tìm được một cặp giống nhau.'),
    rule: tr('16 ô (4×4) gồm 4 cặp quà và 8 ô lá trống. Mỗi lượt chơi được mở tối đa 2 cặp (4 ô). Tìm được 1 cặp là kết thúc và nhận đúng quà đó. 1 lượt chơi miễn phí/ngày; hết lượt miễn phí có thể dùng Oxygen để chơi tiếp (Lv.1–10 tốn 500 O₂/lượt, từ Lv.11+ tăng theo cấp số nhân theo level tài khoản).'),
    rewardIds: ['sticker5', 'pot11', 'oxygen'],
    rewardQuantities: { sticker5: 1, pot11: 1, oxygen: 1000 },
    tilePairs: ['sticker5', 'pot11', 'oxygen_1000', 'oxygen_2000'],
    tileRewards: {
      sticker5: { rewardId: 'sticker5', quantity: 1 },
      pot11: { rewardId: 'pot11', quantity: 1 },
      oxygen_1000: { rewardId: 'oxygen', quantity: 1000 },
      oxygen_2000: { rewardId: 'oxygen', quantity: 2000 }
    }
  },
  oxygen: {
    campaignId: 'oxygen-2026-12',
    title: tr('Hơi thở khu vườn'),
    subtitle: tr('Tích luỹ O₂ mở mốc'),
    badge: tr('4 mốc quà'),
    theme: 'cyan',
    icon: '🫧',
    description: tr('Thu thập oxygen trong app, mở khóa từng món quà.'),
    rule: tr('Tính tổng oxygen kiếm được từ hoạt động chơi trong thời gian sự kiện, không tính số dư và không giảm khi tiêu. Oxygen từ quà sự kiện không cộng lại vào tiến độ.'),
    rewardIds: ['fertilizer', 'pot21', 'plant21', 'gemstone'],
    rewardQuantities: { fertilizer: 1, pot21: 1, plant21: 1, gemstone: 500 },
    milestones: [10000, 50000, 100000, 500000]
  },
  level: {
    campaignId: 'level-2026-12',
    title: tr('Nhà vườn trưởng thành'),
    subtitle: tr('Quà thăng cấp tài khoản'),
    badge: tr('3 cấp độ'),
    theme: 'lime',
    icon: '🌱',
    description: tr('Mỗi bước trưởng thành, thêm một phần thưởng.'),
    rule: tr('Tính level tài khoản, không phải level cây. Đã vượt mốc trước sự kiện vẫn được nhận. Mỗi mốc nhận một lần trong sự kiện.'),
    rewardIds: ['oxygen', 'pot20', 'plant20'],
    rewardQuantities: { oxygen: 3000, pot20: 1, plant20: 1 },
    milestones: [5, 15, 50]
  },
  daily: {
    campaignId: 'daily-2026-12',
    title: tr('Bảy ngày xanh'),
    subtitle: tr('Điểm danh tích luỹ'),
    badge: tr('7 ngày quà'),
    theme: 'amber',
    icon: '🎁',
    description: tr('Ghé vườn mỗi ngày, mang quà về nhà.'),
    rule: tr('7 lần điểm danh tích lũy trong sự kiện. Mỗi ngày chỉ nhận 1 lần, bỏ ngày không mất tiến độ. Không được nhận bù nhiều ngày cùng lúc. Ngày tính theo Asia/Ho_Chi_Minh từ backend.'),
    rewardIds: ['oxygen', 'fertilizer', 'oxygen', 'pot8', 'oxygen', 'fertilizer', 'plant8'],
    rewardQuantities: { oxygen: 300, fertilizer: 1, pot8: 1, plant8: 1 }
  },
  monthly: {
    campaignId: 'monthly-2026-12',
    title: tr('30 Ngày Xanh'),
    subtitle: tr('Điểm danh 30 ngày nhận quà ngẫu nhiên'),
    badge: tr('30 ngày/tháng'),
    theme: 'emerald',
    icon: '🗓️',
    description: tr('Mỗi tháng tạo mới ngẫu nhiên 30 phần thưởng: Oxygen, Đá quý, Vé, Phân bón và Xẻng theo độ quý hiếm.'),
    rule: tr('Mỗi tháng (Asia/Ho_Chi_Minh) hệ thống tạo ngẫu nhiên bảng 30 phần thưởng theo độ quý hiếm: Oxygen (Thường), Phân bón (Ít gặp), Xẻng (Hiếm), Đá quý (Sử thi), Vé (Huyền thoại). Sang tháng mới tự động làm mới toàn bộ 30 ngày. Thành viên VIP nhận ×2 số lượng mỗi ngày!'),
    rewardIds: ['oxygen', 'fertilizer', 'shovel', 'gemstone', 'ticket'],
    rewardQuantities: { oxygen: 300, fertilizer: 1, shovel: 1, gemstone: 10, ticket: 1 }
  },
  sand: {
    campaignId: 'sand-2026-12',
    title: tr('Tranh cát'),
    subtitle: tr('1.000 màn chơi'),
    badge: tr('Giải đố'),
    theme: 'emerald',
    icon: '⏳',
    description: tr('Đưa hộp màu lên băng chuyền để hút hết tranh cát.'),
    rule: tr('Hộp đầu tự chạy. Sau một vòng không hút được cát, hộp tự về khay. Chọn hộp cùng màu với cát ở đáy tranh. Mỗi hộp chỉ hút cát ngay phía trên khi đi qua. Số trên hộp là sức chứa còn lại. Hộp đầy tự rời băng chuyền. Chạm hộp đang chạy để thu về hoặc dùng Xếp lại để đổi chỗ hai hộp trong khay.'),
    rewardIds: ['oxygen','gemstone','fertilizer','ticket','sticker7','animal4']
  },
  harvest: {
    campaignId: 'harvest-2026-12',
    title: tr('Thu hoạch khu vườn'),
    subtitle: tr('Cắt cây trưởng thành lên kệ'),
    badge: tr('Kệ thu hoạch'),
    theme: 'emerald',
    icon: '🌾',
    description: tr('Thu hoạch cây trưởng thành (Lv.3+) trong khu vườn để hoàn thiện kệ vật phẩm và nhận trọn bộ phần thưởng.'),
    rule: tr('Mỗi lần đặt 1 cây lên kệ, hệ thống sẽ cắt 1 cây trưởng thành (Lv.3+) cùng loại trong khu vườn của bạn về lại Lv.1. Bạn có thể tiếp tục chăm cây lớn lên để thu hoạch tiếp. Hoàn thiện tất cả ô trên kệ để nhận thưởng!'),
    rewardIds: ['plant20', 'gemstone', 'oxygen'],
    rewardQuantities: { plant20: 1, gemstone: 50, oxygen: 1000 },
    requirements: [
      { plantId: 'plant10', required: 3 },
      { plantId: 'plant2', required: 2 },
      { plantId: 'plant5', required: 2 }
    ]
  }
};

export const catalog = {
  animal4: {
    name: tr('Nhà bướm'),
    subname: tr('Hoàn thành màn 500'),
    icon: '🦋',
    localImage: null,
    quantity: 1,
    rarity: 'legendary'
  },
  plant30: {
    name: 'Lucky Bamboo',
    subname: tr('Cây huyền thoại'),
    icon: '🎍',
    localImage: 'assets/items/plant20.png',
    quantity: 1,
    rarity: 'legendary'
  },
  plant21: {
    name: 'Ficus Elastica',
    subname: tr('Cây hiếm'),
    icon: '🪴',
    localImage: 'assets/items/plant20.png',
    quantity: 1,
    rarity: 'epic'
  },
  plant20: {
    name: 'Prickly Pear Cactus',
    subname: tr('Cây hiếm'),
    icon: '🌵',
    localImage: 'assets/items/plant20.png',
    quantity: 1,
    rarity: 'legendary'
  },
  plant11: {
    name: 'Dracaena trifasciata',
    subname: tr('Lưỡi hổ'),
    icon: '🪴',
    localImage: 'assets/items/plant2.png',
    quantity: 1,
    rarity: 'rare'
  },
  plant10: {
    name: 'Monstera',
    subname: tr('Trầu bà lá xẻ'),
    icon: '🌿',
    localImage: 'assets/items/plant2.png',
    quantity: 1,
    rarity: 'rare'
  },
  plant8: {
    name: 'Schefflera',
    subname: tr('Ngũ gia bì'),
    icon: '🌿',
    localImage: 'assets/items/plant2.png',
    quantity: 1,
    rarity: 'rare'
  },
  plant5: {
    name: 'Calathea',
    subname: tr('Cẩm nhung'),
    icon: '🌱',
    localImage: 'assets/items/plant2.png',
    quantity: 1,
    rarity: 'uncommon'
  },
  plant2: {
    name: 'Aloe Vera',
    subname: tr('Nha đam xanh'),
    icon: '🪴',
    localImage: 'assets/items/plant2.png',
    quantity: 1,
    rarity: 'rare'
  },
  pot30: {
    name: tr('Chậu ống nâu rêu sẫm'),
    subname: tr('Chậu đặc biệt'),
    icon: '🏺',
    localImage: 'assets/items/pot1.png',
    quantity: 1,
    rarity: 'legendary'
  },
  pot21: {
    name: tr('Chậu gốm vân đá xám nâu'),
    subname: tr('Chậu gốm hiếm'),
    icon: '🏺',
    localImage: 'assets/items/pot1.png',
    quantity: 1,
    rarity: 'epic'
  },
  pot20: {
    name: tr('Chậu đất nung viền sọc'),
    subname: tr('Chậu gốm hiếm'),
    icon: '🏺',
    localImage: 'assets/items/pot1.png',
    quantity: 1,
    rarity: 'rare'
  },
  pot11: {
    name: tr('Chậu gốm be chuyển sắc'),
    subname: tr('Chậu gốm'),
    icon: '🏺',
    localImage: 'assets/items/pot1.png',
    quantity: 1,
    rarity: 'rare'
  },
  sticker7: {
    name: tr('Chuông gió cá sứ'), subname: tr('Sticker trang trí'),
    icon: '🎐', localImage: null, quantity: 1, rarity: 'epic'
  },
  sticker5: {
    name: tr('Quả cầu tuyết Noel'),
    subname: tr('Sticker trang trí'),
    icon: '❄️',
    localImage: null,
    quantity: 1,
    rarity: 'epic'
  },
  pot8: {
    name: tr('Chậu đất nung dáng cao'),
    subname: tr('Chậu đất nung'),
    icon: '🏺',
    localImage: 'assets/items/pot1.png',
    quantity: 1,
    rarity: 'rare'
  },
  pot1: {
    name: tr('Chậu Pot1'),
    subname: tr('Chậu gốm kem'),
    icon: '🏺',
    localImage: 'assets/items/pot1.png',
    quantity: 1,
    rarity: 'rare'
  },
  oxygen: {
    name: 'Oxygen',
    subname: tr('Bọt khí O₂'),
    icon: '🫧',
    localImage: 'assets/items/oxygen.png',
    quantity: 300,
    rarity: 'common'
  },
  fertilizer: {
    name: tr('Phân bón'),
    subname: tr('Dưỡng chất cây'),
    icon: '🌿',
    localImage: 'assets/items/fertilizer.png',
    quantity: 1,
    rarity: 'uncommon'
  },
  shovel: {
    name: tr('Xẻng'),
    subname: tr('Di dời cây & chậu'),
    icon: '⛏️',
    localImage: 'assets/items/shovel.png',
    quantity: 1,
    rarity: 'rare'
  },
  gemstone: {
    name: tr('Đá quý'),
    subname: tr('Ngọc quý khu vườn'),
    icon: '💎',
    localImage: 'assets/items/gemstone.png',
    quantity: 10,
    rarity: 'epic'
  },
  ticket: {
    name: tr('Vé thời tiết'),
    subname: tr('Tạo mưa & gió'),
    icon: '🎫',
    localImage: 'assets/items/ticket.png',
    quantity: 1,
    rarity: 'legendary'
  }
};
