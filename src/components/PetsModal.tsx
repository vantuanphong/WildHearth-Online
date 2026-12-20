import { useState } from 'react';
import { BookOpen, Check, Edit3, Fish, Heart, PawPrint, Sprout, X } from 'lucide-react';
import { sfx } from '../game/audio';
import { CROP_META, FISH_META, MONSTER_HABITATS, MONSTER_META } from '../game/data';
import { CaughtPet, CropId, FishId, MonsterSpecies, PlayerSave } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface PetsModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onClose: () => void;
}

type PetTab = 'roster' | 'collection';
type FoodChoice = { kind: 'crop'; id: CropId } | { kind: 'fish'; id: FishId };

const CROP_BOND: Record<CropId, number> = {
  moon_berry: 25,
  gold_shroom: 35,
  ember_flower: 45,
  moss_fruit: 60,
};

export function PetsModal({ save, onUpdate, onClose }: PetsModalProps) {
  const [tab, setTab] = useState<PetTab>('roster');
  const [notice, setNotice] = useState<string | null>(null);
  const [feedingUid, setFeedingUid] = useState<string | null>(null);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2600);
  };

  const selectPet = (uid: string) => {
    sfx.pickup();
    onUpdate({ ...save, activePetUid: uid });
    flash('Đã đổi pet đồng hành!');
  };

  const commitRename = (pet: CaughtPet) => {
    const clean = nameDraft.trim().slice(0, 18) || MONSTER_META[pet.species].name;
    onUpdate({
      ...save,
      pets: save.pets.map((p) => (p.uid === pet.uid ? { ...p, nickname: clean } : p)),
    });
    setEditingUid(null);
    sfx.pickup();
    flash(`Đã đổi tên thành "${clean}"!`);
  };

  const feedPetWith = (pet: CaughtPet, choice: FoodChoice) => {
    const gainBond = choice.kind === 'crop' ? CROP_BOND[choice.id] : FISH_META[choice.id].petXp;
    const itemName = choice.kind === 'crop' ? CROP_META[choice.id].name : FISH_META[choice.id].name;

    if (choice.kind === 'crop' && (save.harvested[choice.id] ?? 0) <= 0) return;
    if (choice.kind === 'fish' && (save.fishCaught[choice.id] ?? 0) <= 0) return;

    let nextBond = pet.bond + gainBond;
    let nextLevel = pet.level;
    let nextDmg = pet.bonusDmg;
    let nextHp = pet.bonusHp;
    let leveledUp = false;
    while (nextBond >= 100) {
      nextBond -= 100;
      nextLevel += 1;
      nextDmg += 3;
      nextHp += 10;
      leveledUp = true;
    }

    sfx.catchSuccess();
    onUpdate({
      ...save,
      harvested:
        choice.kind === 'crop'
          ? { ...save.harvested, [choice.id]: save.harvested[choice.id] - 1 }
          : save.harvested,
      fishCaught:
        choice.kind === 'fish'
          ? { ...save.fishCaught, [choice.id]: save.fishCaught[choice.id] - 1 }
          : save.fishCaught,
      pets: save.pets.map((p) =>
        p.uid === pet.uid
          ? { ...p, level: nextLevel, bond: nextBond, bonusDmg: nextDmg, bonusHp: nextHp }
          : p
      ),
    });
    flash(
      leveledUp
        ? `${pet.nickname} thích ${itemName}! Lên Lv.${nextLevel}!`
        : `Đã cho ${pet.nickname} ăn ${itemName} (+${gainBond} thân thiết).`
    );
  };

  const totalCrops = Object.values(save.harvested).reduce((a, b) => a + b, 0);
  const totalFish = Object.values(save.fishCaught).reduce((a, b) => a + b, 0);
  const caughtSpecies = new Set([...(save.caughtSpecies ?? []), ...save.pets.map((p) => p.species)]);
  const allSpecies = Object.keys(MONSTER_META) as MonsterSpecies[];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách Pet"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140E0A]/75 p-3 md:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="rpg-wood-panel rpg-gold-trim relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl text-[#FFF5DF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#D9A74A]/35 px-5 py-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#FFD0E0]">
              Đàn Pet Thuần Hóa ({save.pets.length})
            </h2>
            <p className="text-xs text-[#E5D4B2] tabular-nums">
              Thức ăn: {totalCrops} nông sản · {totalFish} cá câu · Quái yếu máu bấm F để bắt
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn-wood inline-flex h-9 w-9 items-center justify-center rounded-lg"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#D9A74A]/25 bg-[#3B2212]/60 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('roster')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'roster' ? 'rpg-btn-gold' : 'text-[#E5D4B2] hover:bg-white/10'
            }`}
          >
            <PawPrint className="h-3.5 w-3.5" />
            Đàn Pet ({save.pets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('collection')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'collection' ? 'rpg-btn-gold' : 'text-[#E5D4B2] hover:bg-white/10'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Bộ sưu tập ({caughtSpecies.size}/{allSpecies.length})
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === 'roster' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {save.pets.map((pet) => {
                const meta = MONSTER_META[pet.species];
                const isActive = save.activePetUid === pet.uid;
                const isFeeding = feedingUid === pet.uid;
                return (
                  <div
                    key={pet.uid}
                    className={`rpg-parchment flex flex-col justify-between gap-2.5 rounded-xl p-3.5 ${
                      isActive ? 'ring-2 ring-[#FFD166]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="rpg-parchment-inset flex h-15 w-15 shrink-0 items-center justify-center rounded-xl">
                        <PixelPortrait species={pet.species} tamed size={46} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          {editingUid === pet.uid ? (
                            <input
                              type="text"
                              maxLength={18}
                              value={nameDraft}
                              autoFocus
                              onChange={(e) => setNameDraft(e.target.value)}
                              onBlur={() => commitRename(pet)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(pet);
                              }}
                              className="w-full rounded border-2 border-[#D9A74A] bg-white px-1.5 py-0.5 text-xs font-bold text-[#2B180A]"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUid(pet.uid);
                                setNameDraft(pet.nickname);
                              }}
                              className="inline-flex min-w-0 items-center gap-1 text-left hover:underline"
                              title="Bấm để đổi tên pet"
                            >
                              <h3 className="font-display truncate text-base font-bold text-[#2B180A]">{pet.nickname}</h3>
                              <Edit3 className="h-3 w-3 shrink-0 text-[#7A4E24]" />
                            </button>
                          )}
                          <span className="shrink-0 rounded bg-[#3B2518] px-2 py-0.5 text-[10px] font-bold text-[#FFE082] tabular-nums">
                            Lv.{pet.level}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-[#7A4E24]">{meta.role}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#4C2F18]">{meta.ability}</p>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[10px] font-bold text-[#6B4423] tabular-nums">
                        <span>Thân thiết {pet.bond}/100</span>
                        <span>+{pet.bonusDmg} Công · +{pet.bonusHp} HP</span>
                      </div>
                      <div className="rpg-bar-track h-2.5 w-full overflow-hidden rounded-md">
                        <div className="h-full bg-gradient-to-r from-[#E04F7E] to-[#FF92B7]" style={{ width: `${pet.bond}%` }} />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => selectPet(pet.uid)}
                        disabled={isActive}
                        className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                          isActive ? 'rpg-btn-gold' : 'rpg-btn-green'
                        }`}
                      >
                        {isActive && <Check className="h-3.5 w-3.5" />}
                        {isActive ? 'Đang đi cùng' : 'Dẫn đi theo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedingUid(isFeeding ? null : pet.uid)}
                        className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                          isFeeding ? 'rpg-btn-gold' : 'rpg-btn-wood text-[#FFC4D8]'
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5 fill-current" />
                        {isFeeding ? 'Đóng' : 'Cho ăn'}
                      </button>
                    </div>

                    {/* Choose exact food (Crops AND Caught Fish!) */}
                    {isFeeding && (
                      <div className="space-y-1.5 rounded-lg border border-[#8B6037]/35 bg-[#FFF9EB] p-2">
                        {totalCrops === 0 && totalFish === 0 ? (
                          <p className="text-center text-[11px] font-semibold text-[#6B4423]">
                            Chưa có nông sản hay cá. Hãy thu hoạch hoặc câu cá bên cầu gỗ!
                          </p>
                        ) : (
                          <>
                            <p className="flex items-center gap-1 text-[10px] font-extrabold text-[#4A2C12]">
                              <Sprout className="h-3 w-3 text-[#2D753A]" /> Nông sản · <Fish className="h-3 w-3 text-[#2E6EA6]" /> Cá câu được
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {(Object.keys(CROP_META) as CropId[]).map((id) => {
                                const qty = save.harvested[id] ?? 0;
                                if (qty <= 0) return null;
                                return (
                                  <button
                                    key={`c_${id}`}
                                    type="button"
                                    onClick={() => feedPetWith(pet, { kind: 'crop', id })}
                                    className="rounded-lg border border-[#2D753A]/45 bg-[#E6F7E8] px-2 py-1 text-[10px] font-bold text-[#1E4D26] hover:bg-[#D2F0D6] tabular-nums"
                                  >
                                    {CROP_META[id].name} ×{qty} (+{CROP_BOND[id]})
                                  </button>
                                );
                              })}
                              {(Object.keys(FISH_META) as FishId[]).map((id) => {
                                const qty = save.fishCaught[id] ?? 0;
                                if (qty <= 0) return null;
                                return (
                                  <button
                                    key={`f_${id}`}
                                    type="button"
                                    onClick={() => feedPetWith(pet, { kind: 'fish', id })}
                                    className="rounded-lg border border-[#2E6EA6]/45 bg-[#E6F2FF] px-2 py-1 text-[10px] font-bold text-[#1C4770] hover:bg-[#CFE4FF] tabular-nums"
                                  >
                                    {FISH_META[id].name} ×{qty} (+{FISH_META[id].petXp})
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'collection' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {allSpecies.map((sp) => {
                const meta = MONSTER_META[sp];
                const caught = caughtSpecies.has(sp);
                return (
                  <div
                    key={sp}
                    className={`rpg-parchment flex items-center gap-3 rounded-xl p-3.5 ${caught ? '' : 'opacity-75'}`}
                  >
                    <div className={`rpg-parchment-inset flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${caught ? '' : 'grayscale brightness-50'}`}>
                      <PixelPortrait species={sp} tamed={caught} size={42} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#2B180A]">
                          {caught ? meta.name : 'Chưa thu phục'}
                        </h3>
                        <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${caught ? 'bg-[#2D753A] text-white' : 'bg-[#6E4926] text-[#F0E2C4]'}`}>
                          {caught ? 'Đã có' : 'Chưa gặp'}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-[#7A4E24]">{meta.role}</p>
                      <p className="mt-0.5 text-[10px] text-[#4C2F18]">{MONSTER_HABITATS[sp]}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Always-visible floating feedback toast */}
        {notice && (
          <div className="pointer-events-none absolute right-0 bottom-4 left-0 flex justify-center px-4">
            <div className="rounded-xl border-2 border-[#FF85AE] bg-[#FFF0F5] px-4 py-1.5 text-xs font-bold text-[#6E1B37] shadow-lg">
              {notice}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
