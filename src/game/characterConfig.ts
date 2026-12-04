export type CharacterGender = 'male' | 'female';

export type HatId = 'flat_cap' | 'captain' | 'fedora' | 'none';
export type CoatId =
  | 'trench_teal'
  | 'trench_brown'
  | 'naval_peacoat'
  | 'storm_yellow'
  | 'vest_shirt';
export type BottomId = 'dark_trousers' | 'khaki_pants' | 'navy_pants' | 'pleated_skirt';
export type FootwearId = 'rain_boots' | 'leather_boots' | 'oxford_shoes' | 'naval_boots';
export type AccessoryId = 'lantern' | 'satchel' | 'glasses' | 'scarf' | 'spyglass';

export interface CharacterAppearance {
  gender: CharacterGender;
  name: string;
  hat: HatId;
  coat: CoatId;
  bottom: BottomId;
  footwear: FootwearId;
  accessories: AccessoryId[];
}

export interface WardrobeOption<T extends string> {
  id: T;
  label: string;
  note: string;
  swatch: string;
}

export const HAT_OPTIONS: WardrobeOption<HatId>[] = [
  { id: 'flat_cap', label: 'Mũ Nồi Bê-rê', note: 'Dạ xám than cổ điển', swatch: '#4a5056' },
  { id: 'captain', label: 'Mũ Thuyền Trưởng', note: 'Viền đồng hải quân', swatch: '#1e3048' },
  { id: 'fedora', label: 'Mũ Phớt Trinh Thám', note: 'Vành rộng nâu trầm', swatch: '#593d2b' },
  { id: 'none', label: 'Không Đội Mũ', note: 'Để lộ mái tóc tự nhiên', swatch: '#22262e' },
];

export const COAT_OPTIONS: WardrobeOption<CoatId>[] = [
  { id: 'trench_teal', label: 'Măng-tô Xanh Ngọc', note: 'Vải dày chống gió biển', swatch: '#2c5c61' },
  { id: 'trench_brown', label: 'Măng-tô Nâu Cổ Điển', note: 'Nâu trầm ấm thắt lưng da', swatch: '#6e4b30' },
  { id: 'naval_peacoat', label: 'Áo Khoác Hải Quân', note: 'Xanh đen hai hàng cúc đồng', swatch: '#1d2d44' },
  { id: 'storm_yellow', label: 'Áo Khoác Bão Vàng', note: 'Chống thấm nổi bật đêm bão', swatch: '#c78c28' },
  { id: 'vest_shirt', label: 'Sơ Mi & Ghi-lê', note: 'Gọn nhẹ phong cách lưu trữ', swatch: '#5e5045' },
];

export const BOTTOM_OPTIONS: WardrobeOption<BottomId>[] = [
  { id: 'dark_trousers', label: 'Quần Vải Tối Màu', note: 'Phom gọn nhét cổ ủng', swatch: '#2a2c30' },
  { id: 'khaki_pants', label: 'Quần Kaki Nâu Biển', note: 'Tông cát cổ điển 1990s', swatch: '#7c674f' },
  { id: 'navy_pants', label: 'Quần Xanh Hải Quân', note: 'Đồng bộ áo khoác tàu', swatch: '#21324a' },
  { id: 'pleated_skirt', label: 'Chân Váy Xếp Ly', note: 'Kèm tất dài giữ ấm', swatch: '#3c2b35' },
];

export const FOOTWEAR_OPTIONS: WardrobeOption<FootwearId>[] = [
  { id: 'rain_boots', label: 'Ủng Cao Su Đi Mưa', note: 'Chống trượt lấm bùn biển', swatch: '#213638' },
  { id: 'leather_boots', label: 'Boot Da Cổ Cao', note: 'Da bò nâu thắt dây đồng', swatch: '#5e3a22' },
  { id: 'oxford_shoes', label: 'Giày Tây Cổ Điển', note: 'Da đen mũi bo thanh lịch', swatch: '#1c1d21' },
  { id: 'naval_boots', label: 'Ủng Hải Quân Đế Dày', note: 'Bọc thép mũi viền đồng', swatch: '#242e3b' },
];

export const ACCESSORY_OPTIONS: WardrobeOption<AccessoryId>[] = [
  { id: 'lantern', label: 'Đèn Bão Đồng Thau', note: 'Ánh lửa vàng ấm tay phải', swatch: '#e5a93c' },
  { id: 'satchel', label: 'Túi Da & Sổ Manh Mối', note: 'Đeo chéo vai trái đựng sổ', swatch: '#5c3b24' },
  { id: 'scarf', label: 'Khăn Quàng Gió Biển', note: 'Len đỏ rượu giữ ấm cổ', swatch: '#8b2e35' },
  { id: 'glasses', label: 'Kính Gọng Đồng', note: 'Tròn cổ điển cho trinh thám', swatch: '#c9a255' },
  { id: 'spyglass', label: 'Ống Nhòm & La Bàn', note: 'Treo thắt lưng đồng thau', swatch: '#9c7838' },
];

export const DEFAULT_MALE_APPEARANCE: CharacterAppearance = {
  gender: 'male',
  name: 'Minh',
  hat: 'flat_cap',
  coat: 'trench_teal',
  bottom: 'dark_trousers',
  footwear: 'rain_boots',
  accessories: ['lantern', 'satchel'],
};

export const DEFAULT_FEMALE_APPEARANCE: CharacterAppearance = {
  gender: 'female',
  name: 'Linh',
  hat: 'flat_cap',
  coat: 'trench_teal',
  bottom: 'pleated_skirt',
  footwear: 'leather_boots',
  accessories: ['lantern', 'satchel', 'scarf'],
};

const CHAR_STORAGE_KEY = 'hai_dang_dem_xam_character_v1';

export function loadCharacterAppearance(): CharacterAppearance {
  try {
    const raw = localStorage.getItem(CHAR_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MALE_APPEARANCE, accessories: [...DEFAULT_MALE_APPEARANCE.accessories] };
    const parsed = JSON.parse(raw) as Partial<CharacterAppearance>;
    const gender: CharacterGender = parsed.gender === 'female' ? 'female' : 'male';
    const fallback = gender === 'female' ? DEFAULT_FEMALE_APPEARANCE : DEFAULT_MALE_APPEARANCE;
    return {
      gender,
      name:
        typeof parsed.name === 'string' && parsed.name.trim().length > 0
          ? parsed.name.trim().slice(0, 18)
          : fallback.name,
      hat: HAT_OPTIONS.some((o) => o.id === parsed.hat) ? (parsed.hat as HatId) : fallback.hat,
      coat: COAT_OPTIONS.some((o) => o.id === parsed.coat) ? (parsed.coat as CoatId) : fallback.coat,
      bottom: BOTTOM_OPTIONS.some((o) => o.id === parsed.bottom)
        ? (parsed.bottom as BottomId)
        : fallback.bottom,
      footwear: FOOTWEAR_OPTIONS.some((o) => o.id === parsed.footwear)
        ? (parsed.footwear as FootwearId)
        : fallback.footwear,
      accessories: Array.isArray(parsed.accessories)
        ? parsed.accessories.filter((a): a is AccessoryId =>
            ACCESSORY_OPTIONS.some((o) => o.id === a)
          )
        : [...fallback.accessories],
    };
  } catch {
    return { ...DEFAULT_MALE_APPEARANCE, accessories: [...DEFAULT_MALE_APPEARANCE.accessories] };
  }
}

export function saveCharacterAppearance(appearance: CharacterAppearance) {
  try {
    localStorage.setItem(CHAR_STORAGE_KEY, JSON.stringify(appearance));
  } catch {
    // Ignore storage quota errors
  }
}

export function randomizeCharacterAppearance(gender: CharacterGender): CharacterAppearance {
  const pick = <T,>(arr: WardrobeOption<T & string>[]): T =>
    arr[Math.floor(Math.random() * arr.length)].id as T;
  const bottomPool =
    gender === 'male'
      ? BOTTOM_OPTIONS.filter((b) => b.id !== 'pleated_skirt')
      : BOTTOM_OPTIONS;
  const extras: AccessoryId[] = ['lantern', 'satchel'];
  if (Math.random() > 0.45) extras.push('scarf');
  if (Math.random() > 0.5) extras.push('glasses');
  if (Math.random() > 0.5) extras.push('spyglass');

  return {
    gender,
    name: gender === 'female' ? 'Linh' : 'Minh',
    hat: pick<HatId>(HAT_OPTIONS),
    coat: pick<CoatId>(COAT_OPTIONS),
    bottom: pick<BottomId>(bottomPool),
    footwear: pick<FootwearId>(FOOTWEAR_OPTIONS),
    accessories: extras,
  };
}
