import {
  AirVentIcon,
  BathIcon,
  BedDoubleIcon,
  BlindsIcon,
  Building2Icon,
  CheckIcon,
  ClapperboardIcon,
  CookingPotIcon,
  DicesIcon,
  DoorOpenIcon,
  FenceIcon,
  Flower2Icon,
  LampDeskIcon,
  LandmarkIcon,
  ProjectorIcon,
  RefrigeratorIcon,
  SofaIcon,
  ToiletIcon,
  TreesIcon,
  TvIcon,
  WashingMachineIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon theo tên tiện nghi (`amenities.name`), vì API chỉ trả `features` là danh sách tên.
 * Tên viết thường. Đổi tên hay thêm tiện nghi mà không sửa ở đây thì hiện dấu tích.
 */
const FEATURE_ICONS = new Map<string, LucideIcon>([
  ["ban công", FenceIcon],
  ["bồn tắm", BathIcon],
  ["bếp", CookingPotIcon],
  ["máy lạnh", AirVentIcon],
  ["wifi", WifiIcon],
  ["giường size king", BedDoubleIcon],
  ["sofa", SofaIcon],
  ["máy chiếu", ProjectorIcon],
  ["netflix & youtube", ClapperboardIcon],
  ["nhà vệ sinh riêng", ToiletIcon],
  ["bàn tiện ích/trang điểm", LampDeskIcon],
  ["cửa sổ", BlindsIcon],
  ["sân sau", TreesIcon],
  ["board game", DicesIcon],
  ["tv/netflix", TvIcon],
  ["tủ lạnh", RefrigeratorIcon],
  ["máy giặt riêng", WashingMachineIcon],
  ["sân vườn", Flower2Icon],
  ["landmark view", LandmarkIcon],
  ["city view", Building2Icon],
  ["2 phòng ngủ", DoorOpenIcon],
]);

function featureIcon(feature: string): LucideIcon {
  return FEATURE_ICONS.get(feature.normalize("NFC").trim().toLowerCase()) ?? CheckIcon;
}

export function RoomFeatureList({ features }: { features: string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
      {features.map((feature) => {
        const Icon = featureIcon(feature);
        return (
          <li key={feature} className="flex items-center gap-2">
            <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-deep" />
            {feature}
          </li>
        );
      })}
    </ul>
  );
}
