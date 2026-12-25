import { LanguageCode } from './types';

/** Vietnamese for the names and descriptions kept in data.ts, keyed by their English text. */
const VI: Record<string, string> = {
  // Skills
  'Wide Sweep': 'Chém Rộng', 'Arc Slash': 'Chém Vòng', 'Tri-Shot Fan': 'Ba Mũi Tên', 'Leaf Wave': 'Sóng Lá',
  'Broad horizontal swing ahead': 'Chém ngang một vòng rộng phía trước',
  'Fires 3 fanned wind arrows': 'Bắn 3 mũi tên gió hình quạt',
  'Sweeps a wave of magic leaves': 'Quét một làn sóng lá phép',
  'Swift Thrust': 'Đâm Nhanh', 'Piercing Lunge': 'Đâm Xuyên', 'Gale Piercer': 'Tên Xuyên Gió', 'Prism Bolt': 'Tia Lăng Kính',
  'Fast long thrust with light knockback': 'Đâm nhanh, tầm xa, đẩy lùi nhẹ',
  'Arrow pierces through every enemy': 'Mũi tên xuyên qua mọi quái',
  'Fires a straight piercing beam': 'Bắn tia thẳng xuyên mục tiêu',
  'Sky Launch': 'Hất Tung', 'Rising Fang': 'Nanh Đất', 'Gust Shot': 'Tên Cuồng Phong', 'Spore Pillar': 'Cột Bào Tử',
  'Throws foes into the air, where they take 25% more damage': 'Hất tung quái lên, đang trên không thì ăn đòn đau hơn 25%',
  'Throws the target into the air, where it takes 25% more damage': 'Hất tung mục tiêu lên, đang trên không thì ăn đòn đau hơn 25%',
  'A pillar throws the target up, where it takes 25% more damage': 'Cột đất hất mục tiêu lên, đang trên không thì ăn đòn đau hơn 25%',
  'Whirlwind': 'Lốc Xoáy', '360° Blade Spin': 'Xoay Kiếm', 'Arrow Nova': 'Vòng Tên', 'Petal Tempest': 'Bão Cánh Hoa',
  'Spins around hitting nearby packs': 'Xoay tròn, đánh cả đám xung quanh',
  'Fires 8 arrows in a full ring': 'Bắn 8 mũi tên ra mọi hướng',
  'Summons a swirling leaf vortex': 'Gọi lốc lá xoáy quanh người',
  'Sword Flight': 'Ngự Kiếm Phi Hành', 'Step onto a flying sword. Use it again to land': 'Đứng lên phi kiếm mà bay. Dùng lần nữa để đáp',
  'Dash Strike': 'Lướt Chém', 'Flash Cut': 'Chém Chớp', 'Vault Shot': 'Lùi Bắn', 'Seed Blink': 'Dịch Chuyển Hạt',
  'Lunges forward through enemies': 'Lao thẳng xuyên qua quái',
  'Backsteps and fires a counter shot': 'Lùi lại và bắn trả',
  'Dashes while leaving arcane orbs': 'Lướt đi và bắn cầu phép',
  'Seedbreaker': 'Phá Hạt', 'Earth Slam': 'Dậm Đất', 'Starfall Arrow': 'Tên Sao Rơi', 'Forest Meteor': 'Thiên Thạch Rừng',
  'Heavy slam, +25% seed drop': 'Đòn nặng, +25% rơi hạt giống',
  'Explodes on impact and stuns': 'Nổ khi chạm đất và làm choáng',
  'Calls a massive splashing burst': 'Gọi thiên thạch nổ trên diện rộng',
  'Bloom Heal': 'Nở Hoa', 'Forest Breath': 'Hơi Thở Rừng', 'Gentle Breeze': 'Gió Nhẹ', 'Healing Ring': 'Vòng Hồi Máu',
  'Heals HP & sweeps nearby foes': 'Hồi máu và đánh quái ở gần',
  'Heals HP & refreshes stamina': 'Hồi máu và thể lực',
  'Big heal + accelerates nearby crops': 'Hồi nhiều máu, cây gần đó lớn nhanh hơn',
  'Binding Vine': 'Dây Trói', 'Root Snare': 'Bẫy Rễ', 'Vine Arrow': 'Tên Dây Leo', 'Creeping Grip': 'Rễ Siết',
  'Slows foes for easier pet capture': 'Làm chậm quái để dễ thu phục',
  'Fires tangling vines from afar': 'Bắn dây leo quấn từ xa',
  'Locks enemies in front of you': 'Giữ chân quái trước mặt',
  'Spirit Burst': 'Nổ Linh Lực', 'Soul Wave': 'Sóng Linh Hồn', 'Focus Shot': 'Tên Tập Trung', 'Spirit Orb': 'Cầu Linh Lực',
  'Projects a mid-range blade wave': 'Phóng sóng kiếm tầm trung',
  'High-crit precision arrow': 'Mũi tên chuẩn, dễ chí mạng',
  'Arcane orb detonates on contact': 'Cầu phép nổ khi chạm quái',
  'Ember Nova': 'Vòng Lửa', 'Judgment Ring': 'Vòng Phán Quyết', 'Dragon Volley': 'Loạt Tên Rồng', 'Hearth Nova': 'Bùng Lửa',
  'Massive ring of fire around you': 'Vòng lửa lớn thiêu cả vùng',
  'Fires 5 piercing flame arrows': 'Bắn tên lửa xuyên mục tiêu',
  'Huge fireball explodes in area': 'Cầu lửa lớn nổ trên diện rộng',
  'Ember Aura': 'Hào Quang Lửa', 'Spring Aura': 'Hào Quang Suối', 'Gale Aura': 'Hào Quang Gió',
  'Iron Guard': 'Giáp Sắt', 'Combo Flow': 'Nhịp Combo', 'Lucky Harvest': 'Mùa Bội Thu',
  'Burn 110px · +12% Crit DMG': 'Đốt quái ở gần, +12% sát thương chí mạng',
  'Heal 3% HP/4s · +18% Stamina': 'Hồi 3% máu mỗi 4 giây, +18% hồi thể lực',
  '+14% Speed · -15% Dash CD': '+14% tốc độ, lướt hồi nhanh hơn 15%',
  '-18% DMG Taken · Wider Parry': 'Giảm 18% sát thương nhận, dễ phản đòn hơn',
  '+12% Crit/5 hits · -10% Card CD': '+12% chí mạng mỗi 5 đòn, thẻ hồi nhanh hơn 10%',
  '+20% Gold/Dust · +10% Taming': '+20% vàng và bụi, cho thú ăn mau đầy hơn 10%',

  // Card details
  Common: 'Thường', Rare: 'Hiếm', Epic: 'Sử thi', Legendary: 'Huyền thoại',
  Wind: 'Gió', Earth: 'Đất', Nature: 'Cây', Spirit: 'Linh', Fire: 'Lửa',
  Wildfire: 'Cháy rừng', Firestorm: 'Bão lửa', Sandstorm: 'Bão cát', Pierce: 'Xuyên thấu', Thornbloom: 'Gai nở',
  Damage: 'Sát thương', 'Crit Rate': 'Chí mạng', 'Attack Speed': 'Tốc độ đánh', Lifesteal: 'Hút máu',
  'Seed Drop': 'Rơi hạt giống', 'Taming Speed': 'Thú ăn mau đầy', 'Stamina Regen': 'Hồi thể lực', 'Area Size': 'Phạm vi',

  // Bonus texts shown in combat
  'WILDFIRE! +35% DMG': 'Cháy rừng! +35% sát thương',
  'FIRESTORM! +25% DMG': 'Bão lửa! +25% sát thương',
  'SANDSTORM! +25% DMG': 'Bão cát! +25% sát thương',
  'PIERCE! +30% CRIT': 'Xuyên thấu! +30% chí mạng',
  'THORNBLOOM! +20% DMG': 'Gai nở! +20% sát thương',
  'Chain strike +40% crit': 'Nối đòn +40% chí mạng',
  'Vortex boost +35% dmg': 'Lốc xoáy +35% sát thương',
  'Burst +35% dmg': 'Bùng nổ +35% sát thương',
  'Wildfire +45% dmg': 'Cháy rừng +45% sát thương',

  // Farm, pond and kitchen
  'Wild Berry': 'Dâu Rừng', 'Blueberry': 'Việt Quất', 'Apple': 'Táo', 'Orange': 'Cam',
  'Moon Berry': 'Dâu Trăng', 'Gold Shroom': 'Nấm Vàng', 'Ember Flower': 'Hoa Lửa', 'Moss Fruit': 'Quả Rêu',
  'Golden Carp': 'Cá Chép Vàng', 'Blossom Koi': 'Cá Koi Hoa', 'Moon Fish': 'Cá Trăng',
  'River Goby': 'Cá Bống', 'Stone Crab': 'Cua Đá', 'River Pike': 'Cá Chó', 'Red Salmon': 'Cá Hồi Đỏ', 'Falls Arowana': 'Cá Rồng Thác',
  'Forest Eel': 'Lươn Rừng', 'Frost Koi': 'Cá Koi Băng', 'Coral Bream': 'Cá Tráp San Hô',
  Perch: 'Cá Rô', Catfish: 'Cá Trê', 'River Prawn': 'Tôm Càng', 'Old Snakehead': 'Cá Lóc Cụ',
  'Ice Minnow': 'Cá Bống Băng', 'Crystal Char': 'Cá Hồi Pha Lê', 'Glacier Sturgeon': 'Cá Tầm Băng',
  Mackerel: 'Cá Nục', 'Beach Crab': 'Cua Biển', Octopus: 'Bạch Tuộc', Pufferfish: 'Cá Nóc', Seahorse: 'Cá Ngựa', 'Baby Shark': 'Cá Mập Con', Swordfish: 'Cá Kiếm',
  'Moonberry Pie': 'Bánh Dâu Trăng', 'Golden Shroom Stew': 'Nấm Vàng Hầm', 'Ember Spice Skewer': 'Xiên Nướng Cay', 'Moonlit Sashimi': 'Sashimi Trăng',
  '+15% Taming Speed & +12% Move Speed': 'Thú ăn mau đầy hơn 15%, +12% tốc độ chạy',
  '+35 Max HP & +12% Damage': '+35 máu tối đa, +12% sát thương',
  '+22% Damage & +8% Move Speed': '+22% sát thương, +8% tốc độ chạy',
  '+45 Max HP, +18% Damage & +15% Taming': '+45 máu tối đa, +18% sát thương, thú ăn mau đầy hơn 15%',

  // Home
  'Cozy Cottage': 'Nhà Tranh', 'Timber Lodge': 'Nhà Gỗ', 'Blossom Manor': 'Nhà Vườn', 'Hearth Keep': 'Dinh Thự',
  'Humble hearth & garden': 'Nhà nhỏ với mảnh vườn',
  Wool: 'Cuộn len',
  '+28 Max HP · +2 farm plots': '+28 máu tối đa, thêm 2 ô đất',
  '+56 Max HP · +4 farm plots': '+56 máu tối đa, thêm 4 ô đất',
  '+84 Max HP · +6 farm plots': '+84 máu tối đa, thêm 6 ô đất',

  // Monsters
  'Leaf Slime': 'Slime Lá', 'Spore Cap': 'Nấm Bào Tử', 'Ember Fox': 'Cáo Lửa', 'Cloud Sheep': 'Cừu Mây', 'Moss Golem': 'Golem Rêu', 'Cave Bat': 'Dơi Hang', Wisp: 'Đốm Linh', 'River Otter': 'Rái Cá Sông', 'Mountain Goat': 'Dê Núi', 'Storm Hawk': 'Chim Ưng Bão', 'Lantern Crab': 'Cua Đèn', 'Bell Jelly': 'Sứa Chuông', 'Thorn Puffer': 'Cá Nóc Gai', Sicklefin: 'Cá Mập Vây Liềm',
  'Gardener & Healer': 'Làm vườn, hồi máu', 'Loot Collector': 'Nhặt đồ', 'Ranged Striker': 'Bắn xa', 'Soft Guardian': 'Bảo vệ', 'Stun Bruiser': 'Đánh choáng', 'Swift Biter': 'Cắn nhanh', 'Spell Caster': 'Ném phép', 'Stone Skipper': 'Ném đá', 'Cliff Climber': 'Leo vách',
  'Banks of the northern river': 'Hai bên bờ sông phía bắc',
  'Slopes of Storm Mountain': 'Sườn Núi Bão',
  'Meadow edge of Hunting Woods (common)': 'Bìa Rừng Săn, rất hay gặp',
  'Beneath tall pines in mid-woods': 'Dưới tán thông giữa rừng',
  'Eastern ridge & dusk prowls (ranged)': 'Phía đông rừng, hay ra lúc chiều tối',
  'Northern hills & snowy weather': 'Đồi phía bắc, những ngày có tuyết',
  'Both caves, up near the ceiling': 'Cả hai hang, bay sát trần',
  'Frost Cavern, around the crystals': 'Hang Băng, quanh những khối pha lê',
  'Deep woods, cavern & Boss arenas': 'Rừng sâu, hang động và chỗ boss',
  'Elder Moss Golem': 'Golem Rêu Cổ', 'Emberclaw Behemoth': 'Quái Thú Vuốt Lửa', 'Glacier Warden': 'Kẻ Canh Băng', 'Moonfang Alpha': 'Sói Nanh Trăng',
  'Moonfang Alpha (Night)': 'Sói Nanh Trăng, ban đêm',

  // Hero colours
  'Sun Gold': 'Vàng Nắng', 'Forest Leaf': 'Xanh Lá', 'River Blue': 'Xanh Sông', Blossom: 'Hồng Đào', 'Moon Violet': 'Tím Trăng', 'Hearth Ember': 'Cam Lửa',
};

/** The player's language for a text that comes from data.ts. */
/** What someone is called who picked no name. */
export const NAMELESS: [string, string] = ['Wayfarer', 'Lữ khách'];

export function localize(text: string, lang: LanguageCode = 'en'): string {
  return lang === 'vi' ? VI[text] ?? text : text;
}
