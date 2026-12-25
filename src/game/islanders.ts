import { dress, hair, hood, overalls, tunic } from './tints';
import type { House, WorldNpc } from './village';

/** The hamlet on Keepers' Isle. A door carries the name of whoever owns the house. */
export const SEA_HOUSES: Array<House & { id: string }> = [
  { id: 'orla', x: -2930, y: 440, w: 128, roof: '#4C6E8A' },
  { id: 'bo', x: -2740, y: 388, w: 134, roof: '#A5673A' },
  { id: 'runa', x: -2556, y: 456, w: 128, roof: '#6B7F4E' },
];

export const ISLANDERS: WorldNpc[] = [
  {
    id: 'orla', islander: true, home: 'orla', name: 'Orla', role: ['light keeper', 'người giữ đèn'], x: -3006, y: 516, sprite: 'hero',
    tint: [hood('#39536B'), tunic('#D8CBA6'), hair('#C9C6BE')],
    lines: [
      ['West of the reef the swells throw small boats back. Do not argue with them.', 'Qua khỏi rạn là sóng lớn, xuồng nhỏ bị hất ngược về liền. Đừng ráng.'],
      ['When the tower on your shore burns, I light mine in answer.', 'Bên bạn mà thắp tháp lên là bên này tôi thắp đèn trả lời liền.'],
      ['The Kestrel went down south of here. Nobody ever fetched her chest.', 'Tàu Chim Cắt chìm ở phía nam đảo. Cái rương trên đó chưa ai lấy.'],
      ['A light does not stop the storm. It tells you where home is.', 'Đèn đâu có cản được bão. Nó chỉ cho mình biết nhà ở hướng nào.'],
    ],
  },
  {
    id: 'bo', islander: true, home: 'bo', homeVia: [[-2758, 600], [-2740, 520]], name: 'Bo', role: ['boat mender', 'thợ sửa thuyền'], x: -2822, y: 640, sprite: 'blacksmith',
    tint: [
      { hue: [185, 260], sat: 0, light: [0.12, 0.6], y: [0, 0.3], to: '#4A3A34' },
      { hue: [185, 240], sat: 0.05, light: [0.15, 0.7], y: [0.4, 0.68], to: '#B8763C' },
    ],
    lines: [
      ['Rocks do more harm than sharks. Let go before you land.', 'Đá phá thuyền còn hơn cá mập. Sắp cập bờ thì thả lái cho nó trôi.'],
      ['A cracked hull still floats. It only sulks.', 'Thuyền nứt vẫn nổi, chỉ là nó ì ra đó thôi.'],
      ['Three planks of pine mend almost anything.', 'Ba khúc gỗ thông là vá được gần hết mọi thứ.'],
    ],
  },
  {
    id: 'runa', islander: true, home: 'runa', name: 'Runa', role: ['smokes fish', 'hun khói cá'], service: 'shop', hours: [7, 20], x: -2606, y: 578, sprite: 'merchant',
    tint: [hair('#7A3E2A'), dress('#4E7C74')],
    lines: [
      ['Bring me what you catch. I pay the same as the village.', 'Câu được gì cứ mang qua đây. Mình mua bằng giá trong làng.'],
      ['A shark shows you its fin first. Move when the fin goes under.', 'Cá mập lú cái vây lên trước. Vây lặn xuống là phải né liền.'],
      ['Bell jellies toll before they sting. Stay outside the ring.', 'Sứa Chuông rung lên một tiếng rồi mới chích. Đứng ngoài vòng là không sao.'],
    ],
  },
  {
    id: 'pip', islander: true, home: 'runa', homeVia: [[-2740, 560], [-2622, 524]], name: 'Pip', role: ['island kid', 'nhóc trên đảo'], x: -2740, y: 566, sprite: 'farmer', height: 38, speed: 56,
    tint: [overalls('#D0803A')],
    route: [[-2740, 566], [-2752, 690], [-2740, 566], [-2826, 524], [-2740, 566], [-2624, 524], [-2740, 566], [-2740, 460]],
    lines: [
      ['There are oysters on Sevenhue Reef! You can stand up out there!', 'Ngoài Rạn Bảy Màu có trai đó! Ra ngoài đó đứng được luôn á!'],
      ['A crab stole my shoe. The one with the lamp on its back.', 'Cua lấy mất giày của em rồi. Cái con có đèn trên lưng đó.'],
      ['Did you come in a boat? Can I ring the bell?', 'Anh chị đi thuyền tới hả? Cho em rung chuông với!'],
    ],
  },
];
