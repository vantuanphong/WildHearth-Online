import { generateCard } from './data';
import { isClose } from './friends';
import { UNDER_FALLS } from './north';
import { Goods, takeItem } from './petFood';
import { addRopes } from './ropes';
import { FavorState, MonsterSpecies, PetSpecies, PlayerSave, WoodId } from './types';
import { STONE_RING } from './places';
import { LOOKOUT } from './vista';
import { readWoods } from './wood';

type Text = [en: string, vi: string];
type Goal =
  | { kind: 'bring'; what: Goods; need: number }
  | { kind: 'beat'; species: MonsterSpecies; need: number }
  | { kind: 'catch'; species: PetSpecies; need: 1 }
  | { kind: 'visit'; x: number; y: number; near: number; need: 1 };

interface Favor {
  title: Text;
  asks: Text;
  yes: Text;
  /** Shown on screen until it is done. */
  line: Text;
  goal: Goal;
  thanks: Text;
  gives: Text;
  give: (save: PlayerSave) => PlayerSave;
}

const pay = (gold: number, rest: (s: PlayerSave) => Partial<PlayerSave> = () => ({})) => (s: PlayerSave): PlayerSave => ({ ...s, gold: s.gold + gold, ...rest(s) });

/** What people only ask of somebody they trust, one each. */
export const FAVORS: Record<string, Favor> = {
  mina: {
    title: ['One crate of apples', 'Một thùng táo'],
    asks: ['A girl came by with an empty cart, wanting to start a stall like I did. I want to give her a first crate. Would you pick me six apples? Picked ones, not bought.', 'Hôm qua có một bạn đẩy xe trống ngang đây, nói muốn mở quầy như mình hồi đó. Mình muốn tặng bạn ấy thùng táo đầu tiên. Bạn hái giúp mình sáu trái nha, táo hái chứ đừng mua.'],
    yes: ['Six apples', 'Để mình hái'], line: ['Apples for Mina', 'Hái táo cho Mina'], goal: { kind: 'bring', what: { kind: 'fruit', id: 'apple' }, need: 6 },
    thanks: ['She cried a little. Then she tried to sell me one back. She will do fine.', 'Bạn ấy khóc một chút, xong quay qua bán lại cho mình một trái. Vậy là buôn bán được rồi đó.'],
    gives: ['180 gold and 3 potions', '180 vàng và 3 bình máu'], give: pay(180, (s) => ({ potions: s.potions + 3 })),
  },
  bram: {
    title: ['The first sword', 'Thanh kiếm đầu tay'],
    asks: ['That broken sword under my anvil. I know why it snapped now: bad ore. Golems wear the good kind on their backs. Knock down four and I will forge it again, properly.', 'Thanh kiếm gãy dưới đe đó, giờ tôi biết vì sao nó gãy rồi: quặng dở. Golem mang quặng tốt trên lưng. Hạ giúp tôi bốn con, tôi rèn lại nó cho đàng hoàng.'],
    yes: ['Four golems', 'Để tôi lo'], line: ['Beat golems for Bram', 'Hạ golem lấy quặng cho Bram'], goal: { kind: 'beat', species: 'golem', need: 4 },
    thanks: ['Listen to it ring. Thirty years late, but it is a sword.', 'Nghe tiếng nó ngân chưa. Trễ ba mươi năm, mà giờ nó mới là kiếm.'],
    gives: ['200 gold and 80 dust', '200 vàng và 80 bụi'], give: pay(200, (s) => ({ dust: s.dust + 80 })),
  },
  rowan: {
    title: ['A share for the slimes', 'Phần của tụi slime'],
    asks: ['The slimes water my rows every night and I am out of what they like. Three gold shrooms would do. A deal is a deal, even with a slime.', 'Đêm nào tụi slime cũng ra tưới ruộng cho tôi, mà tôi hết món tụi nó thích rồi. Cho tôi xin ba nấm vàng. Đã hứa thì phải giữ, hứa với slime cũng vậy.'],
    yes: ['Three shrooms', 'Để mình kiếm'], line: ['Gold shrooms for Rowan', 'Nấm vàng cho Rowan'], goal: { kind: 'bring', what: { kind: 'crop', id: 'gold_shroom' }, need: 3 },
    thanks: ['They ate the lot and left these in the mud. Seeds! You should have them.', 'Tụi nó ăn sạch rồi để lại mấy cái này dưới bùn. Hạt giống đó! Bạn cầm về trồng đi.'],
    gives: ['100 gold and 4 moss fruit seeds', '100 vàng và 4 hạt quả rêu'], give: pay(100, (s) => ({ seeds: { ...s.seeds, moss_fruit: (s.seeds.moss_fruit ?? 0) + 4 } })),
  },
  maple: {
    title: ['Two small blankets', 'Hai cái chăn nhỏ'],
    asks: ['Timo and Bee pull one blanket back and forth all night. Three balls of wool and I can knit a second. Do not tell them, they will ask every hour whether it is finished.', 'Timo với Bee đêm nào cũng giành nhau một cái chăn. Có ba cuộn len là bà đan thêm được cái nữa. Cháu đừng nói tụi nó nghe, không thôi cứ một tiếng nó hỏi bà một lần.'],
    yes: ['Three balls of wool', 'Để cháu kiếm len'], line: ['Wool for Maple', 'Len cho bà Maple'], goal: { kind: 'bring', what: { kind: 'wool', id: 'wool' }, need: 3 },
    thanks: ['Now they both want the new one. Well. At least they are warm while they argue.', 'Giờ hai đứa lại giành nhau cái mới. Thôi kệ, cãi nhau mà ấm là được rồi.'],
    gives: ['220 gold and 40 dust', '220 vàng và 40 bụi'], give: pay(220, (s) => ({ dust: s.dust + 40 })),
  },
  poppy: {
    title: ['The flower called Bram', 'Bông hoa tên Bram'],
    asks: ['It wilted. Yes, that one. It is an ember flower and it is lonely, I think. Bring me two more so it has company? And not a word at the forge.', 'Nó héo rồi. Ừ, bông đó đó. Nó là hoa lửa, chắc nó buồn vì có một mình. Bạn đem cho mình hai bông nữa để chung với nó nha? Mà đừng hé răng gì ở lò rèn đó.'],
    yes: ['Not a word', 'Mình không nói đâu'], line: ['Ember flowers for Poppy', 'Hoa lửa cho Poppy'], goal: { kind: 'bring', what: { kind: 'crop', id: 'ember_flower' }, need: 2 },
    thanks: ['It stood up overnight! And he came by and asked what it was called. I said Gerald.', 'Qua một đêm là nó tươi lại liền! Mà ổng ghé hỏi bông này tên gì. Mình nói tên Tèo.'],
    gives: ['120 gold and 5 ember flower seeds', '120 vàng và 5 hạt hoa lửa'], give: pay(120, (s) => ({ seeds: { ...s.seeds, ember_flower: (s.seeds.ember_flower ?? 0) + 5 } })),
  },
  hana: {
    title: ['What grandmother put in', 'Bà đã bỏ gì vào nồi'],
    asks: ['I dreamed about the stew, and there was a fish in it that shone. A moon fish. It would explain everything. They only rise at night, or in fog. One is enough.', 'Mình nằm mơ thấy nồi hầm, trong đó có con cá phát sáng. Cá trăng! Vậy là đúng rồi. Nó chỉ nổi lên ban đêm hoặc lúc có sương. Một con thôi là đủ.'],
    yes: ['One moon fish', 'Để mình đi câu'], line: ['A moon fish for Hana', 'Cá trăng cho Hana'], goal: { kind: 'bring', what: { kind: 'fish', id: 'moon_fish' }, need: 1 },
    thanks: ['That is it. That is her kitchen. I have written it down this time.', 'Đúng vị này rồi. Y như bếp của bà. Lần này mình ghi lại rồi nha.'],
    gives: ['200 gold and 4 potions', '200 vàng và 4 bình máu'], give: pay(200, (s) => ({ potions: s.potions + 4 })),
  },
  nora: {
    title: ['The one who did not come back', 'Người không quay về'],
    asks: ['I say nobody was ever lost at this gate. That is not quite true. Someone went up the river long ago, laughing, with bare feet. My count has been off by one ever since. If you go past the falls, look behind the water.', 'Tôi hay nói chưa ai đi qua cổng này mà không về. Thật ra không hẳn. Hồi lâu lắm có một người đi ngược sông, vừa cười vừa đi chân đất. Từ đó sổ của tôi lúc nào cũng thiếu một. Bạn có lên thác thì ngó thử sau màn nước giùm tôi.'],
    yes: ['I will look', 'Tôi sẽ ngó thử'], line: ['Look behind Silver Falls for Nora', 'Ngó sau Thác Bạc cho Nora'], goal: { kind: 'visit', ...UNDER_FALLS, near: 130, need: 1 },
    thanks: ['Alive? Living in a cave, by choice? Ha. Then the count was right all along. She just has not come home yet.', 'Còn sống hả? Tự muốn ở trong hang luôn? Ha. Vậy là sổ tôi đâu có sai. Tại người ta chưa về thôi.'],
    gives: ['250 gold and 2 Silver Ropes', '250 vàng và 2 Dây Bạc'], give: pay(250, (s) => addRopes(s, 'gold', 2)),
  },
  otto: {
    title: ['Something in the woodpile', 'Có gì trong đống gỗ'],
    asks: ['Mushrooms walked out of my best oak last night. Walked. More of them are breeding in the Hunting Woods. Get rid of five before they find the rest of my timber.', 'Đêm qua nấm chui ra từ khúc sồi xịn nhất của tôi rồi đi mất. Đi bằng chân đàng hoàng. Trong Rừng Săn còn cả đống. Hạ giúp tôi năm con, trước khi tụi nó mò tới chỗ gỗ còn lại.'],
    yes: ['Five mushrooms', 'Để tôi lo'], line: ['Beat mushrooms for Otto', 'Hạ nấm cho Otto'], goal: { kind: 'beat', species: 'mushroom', need: 5 },
    thanks: ['Quiet in the yard at last. I looked at your house again, by the way. Still leaning.', 'Sân yên rồi. Mà tôi có ngó lại nhà bạn. Vẫn nghiêng.'],
    gives: ['260 gold', '260 vàng'], give: pay(260),
  },
  iris: {
    title: ['Drawings that flew off', 'Mấy bức vẽ bay mất'],
    asks: ['I left a window open and four drawings went out with the wisps. They carry anything that glows. Beat four and the paper should fall out of them.', 'Mình quên đóng cửa sổ, bốn bức vẽ bay theo tụi đốm linh mất tiêu. Cái gì phát sáng là tụi nó tha đi. Bạn hạ bốn con là giấy rớt ra à.'],
    yes: ['Four drawings', 'Để mình tìm về'], line: ['Beat wisps for Iris', 'Hạ đốm linh cho Iris'], goal: { kind: 'beat', species: 'wisp', need: 4 },
    thanks: ['All four. And look, one of them has your hood on it. I did not draw that.', 'Đủ bốn bức. Mà nhìn nè, có một bức vẽ người đội mũ giống bạn. Mình đâu có vẽ bức này.'],
    gives: ['100 gold and an epic card', '100 vàng và 1 thẻ sử thi'], give: pay(100, (s) => ({ cards: [...s.cards, generateCard(undefined, 'epic')] })),
  },
  finn: {
    title: ['Under the dock', 'Dưới cầu hồ'],
    asks: ['It is time I said hello to the big one again. It will not look at a worm any more, it wants river prawns. Two, caught in the morning. I would go, but it knows my footsteps.', 'Tới lúc tôi ra chào con cá to đó rồi. Giờ nó chê giun, chỉ ăn tôm sông thôi. Kiếm giúp tôi hai con, câu buổi sáng mới có. Tôi đi cũng được, mà nó quen tiếng chân tôi rồi.'],
    yes: ['Two prawns', 'Để mình câu'], line: ['River prawns for Finn', 'Tôm sông cho Finn'], goal: { kind: 'bring', what: { kind: 'fish', id: 'river_prawn' }, need: 2 },
    thanks: ['Came up, took both, looked me in the eye and left. We are getting old, the two of us.', 'Nó nổi lên, ăn hết hai con, nhìn tôi một cái rồi lặn. Hai đứa tôi cùng già rồi.'],
    gives: ['160 gold and 5 golden lures', '160 vàng và 5 mồi vàng'], give: pay(160, (s) => ({ bait: { worm: s.bait?.worm ?? 0, shiny: (s.bait?.shiny ?? 0) + 5 } })),
  },
  kelda: {
    title: ['Something from down there', 'Chút gì đó dưới kia'],
    asks: ['Do they still have the orange trees by the lake? I have not tasted one since I came up here. Do not tell me I could walk down. I know I could.', 'Dưới hồ còn mấy cây cam không? Từ hồi lên đây tôi chưa ăn lại trái nào. Đừng nói là tôi đi xuống được. Tôi biết là đi được chứ.'],
    yes: ['I will bring four', 'Để tôi mang lên bốn trái'], line: ['Oranges for Kelda', 'Cam cho Kelda'], goal: { kind: 'bring', what: { kind: 'fruit', id: 'orange' }, need: 4 },
    thanks: ['Sour. They were always sour. Tell the one at the gate I said hello.', 'Chua. Hồi đó tới giờ vẫn chua. Cho tôi gửi lời chào người gác cổng nha.'],
    gives: ['200 gold and 60 dust', '200 vàng và 60 bụi'], give: pay(200, (s) => ({ dust: s.dust + 60 })),
  },
  sage: {
    title: ['Cold knees', 'Lạnh đầu gối'],
    asks: ['Eighty years on this rock and my knees have started to complain. Would a sheep part with some wool? Four tufts. I would fetch it myself, but if they see me land in the village they will want lessons.', 'Tám mươi năm ngồi trên đá, giờ hai cái đầu gối bắt đầu than. Xin cừu giúp tôi ít len được không? Bốn nắm thôi. Tôi tự xuống lấy cũng được, mà dân làng thấy tôi đáp xuống là đòi học hết.'],
    yes: ['Four tufts of wool', 'Để con xin'], line: ['Wool for Crane', 'Len cho Hạc'], goal: { kind: 'bring', what: { kind: 'wool', id: 'wool' }, need: 4 },
    thanks: ['Warm. The knees say thank you. The rest of me says fly slower over the pines.', 'Ấm rồi. Hai đầu gối gửi lời cảm ơn. Còn tôi thì nhắc: bay ngang rừng thông nhớ chậm lại.'],
    gives: ['220 gold and 100 dust', '220 vàng và 100 bụi'], give: pay(220, (s) => ({ dust: s.dust + 100 })),
  },
  lila: {
    title: ['The one that holds hands', 'Con thú biết nắm tay'],
    asks: ['Have you seen an otter sleep? They hold on to each other so nobody drifts away. I have never had one here. Go up the river and wait for one. You are good at waiting.', 'Bạn thấy rái cá ngủ chưa? Tụi nó nắm tay nhau để khỏi trôi mất. Mình chưa được nuôi con nào. Bạn lên sông chờ một con đi, bạn giỏi chờ mà.'],
    yes: ['I will wait for one', 'Để mình đi chờ'], line: ['Tame an otter for Lila to meet', 'Thuần 1 con rái cá cho Lila xem'], goal: { kind: 'catch', species: 'otter', need: 1 },
    thanks: ['It took my finger and fell asleep. No, it is yours. I only wanted to know.', 'Nó nắm ngón tay mình rồi ngủ luôn. Không, nó là của bạn mà. Mình chỉ muốn biết thôi.'],
    gives: ['150 gold and 3 Silver Ropes', '150 vàng và 3 Dây Bạc'], give: pay(150, (s) => addRopes(s, 'gold', 3)),
  },
  timo: {
    title: ['The tunnel expedition', 'Đoàn thám hiểm đường hầm'],
    asks: ['The tunnel goes somewhere now! Maybe! I need food for the expedition. Eight red berries. Bee eats three, and I am the captain so I eat five.', 'Hầm thông rồi! Chắc vậy! Em cần đồ ăn cho đoàn thám hiểm. Tám trái dâu rừng nha. Bee ăn ba, còn em là đội trưởng nên em ăn năm.'],
    yes: ['Yes, captain', 'Rõ, đội trưởng'], line: ['Wild berries for Timo', 'Dâu rừng cho Timo'], goal: { kind: 'bring', what: { kind: 'fruit', id: 'red_berry' }, need: 8 },
    thanks: ['It came out in Granny’s cupboard. She was IN the kitchen. But I found treasure on the way, half is yours!', 'Hầm thông ra tủ bếp của bà. Mà bà đang đứng ngay đó! Nhưng em đào được kho báu nè, chia một nửa!'],
    gives: ['60 gold and 90 dust', '60 vàng và 90 bụi'], give: pay(60, (s) => ({ dust: s.dust + 90 })),
  },
  bee: {
    title: ['A golem to the sea', 'Cưỡi golem ra biển'],
    asks: ['Timo says nobody can be friends with a golem. You could! Then I could see one up close, and he would have to say sorry.', 'Timo nói không ai làm bạn với golem được hết. Anh chị làm được mà! Rồi em được coi gần, còn nó phải xin lỗi em.'],
    yes: ['Let us show him', 'Để cho nó coi'], line: ['Tame a golem for Bee to see', 'Thuần 1 con golem cho Bee xem'], goal: { kind: 'catch', species: 'golem', need: 1 },
    thanks: ['It let me sit on its foot! Timo said sorry two times. You can have my lucky card.', 'Nó cho em ngồi lên bàn chân luôn! Timo xin lỗi em hai lần. Cho anh chị lá bài may mắn của em nè.'],
    gives: ['an epic card', '1 thẻ sử thi'], give: pay(0, (s) => ({ cards: [...s.cards, generateCard(undefined, 'epic')] })),
  },
  wren: {
    title: ['What the sea sounds like', 'Tiếng biển nghe ra sao'],
    asks: ['Do not laugh. I have never been to the beach. It is one morning on foot, but the hives need me by noon. They say you can hear the sea in a spiral shell. Would you bring me two, one for each ear?', 'Bạn đừng cười nha. Mình chưa ra biển lần nào. Đi bộ có một buổi sáng thôi, mà trưa là phải về lo tổ ong rồi. Người ta nói áp vỏ ốc xoắn vô tai là nghe được tiếng biển. Bạn kiếm cho mình hai cái, mỗi tai một cái nha?'],
    yes: ['One for each ear', 'Mỗi tai một cái'], line: ['Spiral shells for Wren', 'Vỏ ốc xoắn cho Wren'], goal: { kind: 'bring', what: { kind: 'shell', id: 'shell_spiral' }, need: 2 },
    thanks: ['Oh. It sounds just like a hive. Then I have been living by the sea all along.', 'Ủa. Nghe y như tiếng tổ ong. Vậy là lâu nay mình ở cạnh biển mà không biết.'],
    gives: ['120 gold and 3 jars of honey', '120 vàng và 3 hũ mật ong'], give: pay(120, (s) => ({ honey: (s.honey ?? 0) + 3 })),
  },
  jun: {
    title: ['How far it goes', 'Đường còn bao xa'],
    asks: ['I was on my way to the mountain when I stopped here. They say there is a ledge near the top where you can see everything. Go and sit there for me. If it is worth it, I will go. If not, I will unpack.', 'Hồi ghé đây là mình đang trên đường lên núi. Nghe nói gần đỉnh có mỏm đá nhìn thấy hết mọi thứ. Bạn lên đó ngồi giùm mình đi. Đáng thì mình đi tiếp, không thì mình dỡ đồ ra.'],
    yes: ['I will tell you', 'Để mình kể cho nghe'], line: ['Reach the lookout for Jun', 'Lên mỏm ngắm cảnh cho Jun'], goal: { kind: 'visit', ...LOOKOUT, near: 90, need: 1 },
    thanks: ['And you could see the village from there? The lights and all? Then I think I will unpack.', 'Từ trên đó nhìn thấy cả làng hả? Thấy luôn đèn đóm? Vậy chắc mình dỡ đồ ra thôi.'],
    gives: ['250 gold and 100 dust', '250 vàng và 100 bụi'], give: pay(250, (s) => ({ dust: s.dust + 100 })),
  },
  doran: {
    title: ['Eight wings too many', 'Bốn đôi cánh'],
    asks: ['Bats again last night. Sela slept through it. I counted the poles of the tent until morning. Would you thin them out? Four fewer and I could close my eyes.', 'Đêm qua lại có dơi. Sela ngủ ngon lành, còn tôi ngồi đếm cọc lều tới sáng. Bạn đuổi bớt giúp tôi nha? Bớt được bốn con là tôi chợp mắt được.'],
    yes: ['Four bats', 'Để mình lo'], line: ['Beat bats for Doran', 'Hạ dơi cho Doran'], goal: { kind: 'beat', species: 'bat', need: 4 },
    thanks: ['I slept. Do not tell Sela why.', 'Tôi ngủ được rồi. Đừng nói Sela biết vì sao nha.'],
    gives: ['260 gold and 3 potions', '260 vàng và 3 bình máu'], give: pay(260, (s) => ({ potions: s.potions + 3 })),
  },
  sela: {
    title: ['What the stones say', 'Vòng đá cũ'],
    asks: ['There is a ring of stones up on the west side, older than any map. I cannot leave the post to look. Go stand in the middle for me and tell me if it hums.', 'Mé tây có một vòng đá, cổ hơn mọi tấm bản đồ. Mình không bỏ chốt đi xem được. Bạn ra đứng giữa vòng giúp mình, coi nó có kêu o o không.'],
    yes: ['I will go and listen', 'Để mình ra nghe thử'], line: ['Stand in the ring of old stones for Sela', 'Ra đứng giữa vòng đá cũ cho Sela'], goal: { kind: 'visit', ...STONE_RING, near: 90, need: 1 },
    thanks: ['It hums? Then the gate at the end of the wood hums the same note. I knew it.', 'Có kêu hả? Vậy là cùng một tiếng với cái cổng cuối rừng rồi. Mình đoán có sai đâu.'],
    gives: ['240 gold and 60 dust', '240 vàng và 60 bụi'], give: pay(240, (s) => ({ dust: s.dust + 60 })),
  },
  orla: {
    title: ['The last of the Kestrel', 'Con tàu Chim Cắt'],
    asks: ['I was on watch the night the Kestrel went down. The lamp was lit. It was not enough. I have never gone to look. Would you go to the wreck and stand there a moment for me?', 'Đêm tàu Chim Cắt chìm là phiên trực của tôi. Đèn vẫn sáng, mà không đủ. Từ đó tới giờ tôi chưa dám ra coi. Bạn ra chỗ xác tàu, đứng đó một lát thay tôi được không?'],
    yes: ['I will go', 'Để mình đi'], line: ['Visit the wreck of the Kestrel for Orla', 'Ra xác tàu Chim Cắt thay Orla'], goal: { kind: 'visit', x: -2420, y: 1500, near: 170, need: 1 },
    thanks: ['Palms growing by the hull? Good. That is good. Thank you.', 'Có dừa mọc kế bên thân tàu hả? Vậy tốt rồi. Cảm ơn bạn.'],
    gives: ['320 gold and 80 dust', '320 vàng và 80 bụi'], give: pay(320, (s) => ({ dust: s.dust + 80 })),
  },
  bo: {
    title: ['A mast for the dinghy', 'Cột buồm mới'],
    asks: ['The dinghy on the grass was my first boat. All she needs is a mast, and nothing on this island grows straight. Two lengths of maple from your woods would do it.', 'Cái xuồng úp trên cỏ là chiếc đầu tiên tôi đóng. Giờ chỉ thiếu cột buồm, mà cây trên đảo này cong hết. Cho tôi xin hai khúc gỗ phong bên rừng bạn là xong.'],
    yes: ['Two maple logs', 'Để tôi đem qua'], line: ['Maple wood for Bo', 'Gỗ phong cho Bo'], goal: { kind: 'bring', what: { kind: 'wood', id: 'wood_maple' }, need: 2 },
    thanks: ['Look at that grain. She will sail before the summer is out, and so will Pip, heaven help us.', 'Coi thớ gỗ đẹp chưa. Hết hè này là nó ra khơi, mà thằng nhỏ Pip chắc cũng leo lên theo, khổ chưa.'],
    gives: ['240 gold and 6 pine logs', '240 vàng và 6 gỗ thông'], give: pay(240, (s) => ({ wood: { ...readWoods(s.wood), pine: (s.wood?.pine ?? 0) + 6 } })),
  },
  runa: {
    title: ['Eight arms for the smokehouse', 'Mẻ bạch tuộc'],
    asks: ['My grandmother smoked octopus over apple wood. I have the wood and I have the smoke, but they only come up at night and I am asleep by then. Two would be a proper batch.', 'Hồi xưa bà mình hun bạch tuộc bằng củi táo. Củi có, khói có, mà bạch tuộc chỉ lên ban đêm, giờ đó mình ngủ mất rồi. Hai con là đủ một mẻ.'],
    yes: ['Two octopuses', 'Để mình thức câu'], line: ['Octopuses for Runa', 'Bạch tuộc cho Runa'], goal: { kind: 'bring', what: { kind: 'fish', id: 'octopus' }, need: 2 },
    thanks: ['Smell that? That is my grandmother, right there. Take some coins, and take your time leaving.', 'Bạn nghe mùi không? Đúng mùi của bà mình luôn. Cầm ít tiền đi, mà ở chơi thêm chút đã.'],
    gives: ['280 gold and 4 potions', '280 vàng và 4 bình máu'], give: pay(280, (s) => ({ potions: s.potions + 4 })),
  },
  pip: {
    title: ['The shoe', 'Chiếc giày'],
    asks: ['It was my LEFT shoe. I have hopped for a week. It has to be one of the crabs with a lamp. Can you beat three and ask them? You can ask after.', 'Chiếc giày BÊN TRÁI của em á. Em nhảy lò cò cả tuần rồi. Chắc chắn là mấy con cua có đèn. Đánh ba con rồi hỏi tụi nó giùm em nha? Đánh xong hỏi cũng được.'],
    yes: ['Three crabs', 'Để đó cho mình'], line: ['Beat Lantern Crabs for Pip', 'Hạ Cua Đèn cho Pip'], goal: { kind: 'beat', species: 'crab', need: 3 },
    thanks: ['That is not my shoe. It is BETTER. It has a hole for my toe!', 'Đâu phải giày của em. Mà nó ĐẸP HƠN! Có cái lỗ cho ngón chân nữa nè!'],
    gives: ['200 gold and 2 leather ropes', '200 vàng và 2 dây da'], give: pay(200, (s) => addRopes(s, 'silver', 2)),
  },
};

export const getFavor = (save: PlayerSave, id: string): FavorState | null => save.favors?.[id] ?? null;

function countGoods(save: PlayerSave, what: Goods): number {
  if (what.kind === 'wool') return save.wool ?? 0;
  if (what.kind === 'honey') return save.honey ?? 0;
  if (what.kind === 'shell') return save.shells?.[what.id] ?? 0;
  if (what.kind === 'wood') return save.wood?.[what.id.slice(5) as WoodId] ?? 0;
  if (what.kind === 'juice') return save.juice?.[what.id] ?? 0;
  if (what.kind === 'crop') return save.harvested[what.id] ?? 0;
  return (what.kind === 'fruit' ? save.fruits?.[what.id] : save.fishCaught[what.id]) ?? 0;
}

export function getFavorCount(save: PlayerSave, id: string): number {
  const { goal } = FAVORS[id];
  return Math.min(goal.need, goal.kind === 'bring' ? countGoods(save, goal.what) : getFavor(save, id)?.count ?? 0);
}

/** 'new' to be asked, 'ready' to be thanked, null when there is nothing to talk about. */
export function getFavorTalk(save: PlayerSave, id: string): 'new' | 'ready' | null {
  if (!FAVORS[id]) return null;
  const now = getFavor(save, id);
  if (!now) return isClose(save, id) ? 'new' : null;
  return !now.done && getFavorCount(save, id) >= FAVORS[id].goal.need ? 'ready' : null;
}

export function acceptFavor(save: PlayerSave, id: string): PlayerSave {
  const { goal } = FAVORS[id];
  // Whoever already leads such an animal only has to show it
  const count = goal.kind === 'catch' && save.pets.some((p) => p.species === goal.species) ? 1 : 0;
  return { ...save, favors: { ...save.favors, [id]: { count, done: false } } };
}

export function finishFavor(save: PlayerSave, id: string): PlayerSave {
  const { goal, give } = FAVORS[id];
  if (getFavorTalk(save, id) !== 'ready') return save;
  const paid = goal.kind === 'bring' ? { ...save, ...takeItem(save, goal.what, goal.need) } : save;
  return { ...give(paid), favors: { ...save.favors, [id]: { count: goal.need, done: true } } };
}

/** Those agreed to and not yet thanked for. */
export const getOpenFavors = (save: PlayerSave): string[] => Object.keys(FAVORS).filter((id) => getFavor(save, id)?.done === false);
export const getDoneFavors = (save: PlayerSave): string[] => Object.keys(FAVORS).filter((id) => getFavor(save, id)?.done);

export function getFavorLine(save: PlayerSave, id: string, vi: boolean): string {
  const { line, goal } = FAVORS[id];
  const n = getFavorCount(save, id);
  if (n >= goal.need) return vi ? `${line[1]}: xong, về báo tin` : `${line[0]}: done, go back`;
  return line[vi ? 1 : 0] + (goal.need > 1 ? ` ${n}/${goal.need}` : '');
}

/** Counts something that just happened; returns who can now be told. */
export function countFavor(save: PlayerSave, happened: { beat: string } | { caught: string } | { at: { x: number; y: number } }): { save: PlayerSave; ready: string[]; changed: boolean } {
  const favors = { ...save.favors };
  const ready: string[] = [];
  let changed = false;
  for (const id of getOpenFavors(save)) {
    const { goal } = FAVORS[id];
    const { count } = favors[id];
    if (goal.kind === 'bring' || count >= goal.need) continue;
    const hit = 'beat' in happened ? goal.kind === 'beat' && goal.species === happened.beat
      : 'caught' in happened ? goal.kind === 'catch' && goal.species === happened.caught
      : goal.kind === 'visit' && Math.hypot(goal.x - happened.at.x, goal.y - happened.at.y) < goal.near;
    if (!hit) continue;
    favors[id] = { count: count + 1, done: false };
    changed = true;
    if (count + 1 >= goal.need) ready.push(id);
  }
  return { save: changed ? { ...save, favors } : save, ready, changed };
}

export function readFavors(raw: unknown): Record<string, FavorState> {
  const out: Record<string, FavorState> = {};
  for (const [id, v] of Object.entries((raw ?? {}) as Record<string, Partial<FavorState>>)) {
    if (FAVORS[id] && v) out[id] = { count: Math.max(0, Math.min(FAVORS[id].goal.need, Math.floor(Number(v.count) || 0))), done: v.done === true };
  }
  return out;
}
