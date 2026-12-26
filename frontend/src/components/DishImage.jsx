import { useState } from "react";
import { Utensils } from "lucide-react";

const DEMO_DISH_IMAGES = {
  "Jollof Rice & Grilled Chicken": "/jollof.png",
  "Waakye Special": "/waakye.png",
  "Fried Rice & Crispy Chicken": "/fried-rice.png",
  "Banku & Grilled Tilapia": "/banku-and-tilapia.png",
  "Fufu & Goat Light Soup": "/fufu.png",
  "Omo Tuo & Groundnut Soup": "/omotuo.png",
  Kelewele: "/kelewele.png",
  "Yam Chips & Grilled Wings": "/yam-chips-and-wings.png",
  "Chilled Sobolo": "/sobolo.png",
  "Fresh Pineapple Juice": "/pineapple-juice.png",
  "Bottled Water": "/bottled-water.png",
};

export function DishImage({
  item,
  className = "w-20 h-20 rounded-md bg-surface-muted border shrink-0 flex items-center justify-center overflow-hidden",
  iconClassName = "w-5 h-5 text-text-muted",
}) {
  const fallbackSrc = DEMO_DISH_IMAGES[item?.name] || null;
  const primarySrc = item?.image_url || fallbackSrc;
  const [failedSrc, setFailedSrc] = useState(null);

  let activeSrc = primarySrc;
  if (failedSrc === primarySrc) {
    activeSrc = primarySrc !== fallbackSrc ? fallbackSrc : null;
  } else if (failedSrc === fallbackSrc) {
    activeSrc = null;
  }

  return (
    <div className={className}>
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={item?.name || "Dish"}
          loading="lazy"
          onError={() => setFailedSrc(activeSrc)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Utensils className={iconClassName} />
      )}
    </div>
  );
}
