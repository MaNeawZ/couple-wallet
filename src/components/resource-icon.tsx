import {
  Tag,
  Coffee,
  Car,
  House,
  ShoppingBag,
  Heart,
  Gift,
  Briefcase,
  Plane,
  ShieldCheck,
  Target,
  Wallet,
} from "lucide-react";
const icons = {
  tag: Tag,
  coffee: Coffee,
  car: Car,
  home: House,
  "shopping-bag": ShoppingBag,
  heart: Heart,
  gift: Gift,
  briefcase: Briefcase,
  plane: Plane,
  shield: ShieldCheck,
  target: Target,
  wallet: Wallet,
};
export const iconChoices = [
  ["wallet", "กระเป๋า"],
  ["target", "เป้าหมาย"],
  ["tag", "ป้าย"],
  ["coffee", "กาแฟ"],
  ["car", "รถ"],
  ["home", "บ้าน"],
  ["shopping-bag", "ช้อปปิ้ง"],
  ["heart", "หัวใจ"],
  ["gift", "ของขวัญ"],
  ["briefcase", "งาน"],
  ["plane", "ท่องเที่ยว"],
  ["shield", "เงินสำรอง"],
];
export function ResourceIcon({
  name = "tag",
  size = 20,
}: {
  name?: string;
  size?: number;
}) {
  const Icon = icons[name as keyof typeof icons] || Tag;
  return <Icon size={size} />;
}
