import { useState } from 'react';
import { Check, ShoppingBag, Sparkles, X } from 'lucide-react';
import { SHOP_ITEMS } from '../game/data';
import { HUDState, ShopItem } from '../game/types';

interface ShopModalProps {
  hud: HUDState;
  onBuyOrEquip: (id: string) => { ok: boolean; message: string };
  onClose: () => void;
}

type Tab = 'supplements' | 'gear' | 'gym';

export function ShopModal({ hud, onBuyOrEquip, onClose }: ShopModalProps) {
  const [tab, setTab] = useState<Tab>('supplements');
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const items = SHOP_ITEMS.filter((item) => item.category === tab);

  const isEquipped = (item: ShopItem): boolean => {
    if (item.gearSlot === 'hair') return hud.equipped.hair === item.gearValue;
    if (item.gearSlot === 'top') return hud.equipped.top === item.gearValue;
    if (item.gearSlot === 'accessory' && item.gearValue) {
      return hud.equipped.accessories.includes(item.gearValue as never);
    }
    return false;
  };

  const handleAction = (item: ShopItem) => {
    const res = onBuyOrEquip(item.id);
    setNotice({ text: res.message, ok: res.ok });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b1f2a]/55 p-4"
      onClick={onClose}
    >
      <div
        className="flash-panel flex max-h-[86vh] w-full max-w-3xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#1b1f2a]/15 pb-3">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-6 w-6 text-[#f24e3e]" />
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#1b1f2a]">
              Gym Shop
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono text-lg font-bold tabular-nums text-[#16b5a3]">
              ${hud.cash}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flash-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
              aria-label="Close Shop"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                ['supplements', 'Supplements'],
                ['gear', 'Gear & Style'],
                ['gym', 'Gym Upgrades'],
              ] as [Tab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setNotice(null);
                }}
                className={`flash-btn whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold ${
                  tab === key
                    ? 'bg-[#f7b801] text-[#1b1f2a]'
                    : 'bg-[#f4ead2] text-[#1b1f2a]/80 hover:bg-[#efe1be]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {notice && (
            <span
              className={`text-sm font-bold ${
                notice.ok ? 'text-[#0e8a7c]' : 'text-[#c92a2a]'
              }`}
            >
              {notice.text}
            </span>
          )}
        </div>

        {/* Item Grid */}
        <div className="comic-scroll mt-4 grid grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
          {items.map((item) => {
            const owned =
              item.category === 'gym'
                ? hud.gymUpgrades.includes(item.id)
                : item.category === 'gear'
                ? hud.unlockedItems.includes(item.id)
                : false;
            const equipped = item.category === 'gear' && isEquipped(item);
            const canAfford = hud.cash >= item.price;

            let btnLabel = item.price === 0 ? 'Drink Free' : `Buy $${item.price}`;
            let btnBg = 'bg-[#16b5a3] text-white';
            let disabled = item.category === 'supplements' ? !canAfford : false;

            if (item.category === 'gym' && owned) {
              btnLabel = 'Installed';
              btnBg = 'bg-[#dce4df] text-[#1b1f2a]';
              disabled = true;
            } else if (item.category === 'gear' && owned) {
              if (equipped) {
                btnLabel = item.gearSlot === 'accessory' ? 'Remove' : 'Equipped';
                btnBg = 'bg-[#f7b801] text-[#1b1f2a]';
                disabled = item.gearSlot !== 'accessory';
              } else {
                btnLabel = 'Equip';
                btnBg = 'bg-[#2e86de] text-white';
                disabled = false;
              }
            } else if (!canAfford && item.price > 0) {
              btnBg = 'bg-[#e2e8f0] text-[#64748b]';
              disabled = true;
            }

            return (
              <div
                key={item.id}
                className="flash-panel-sm flex flex-col justify-between gap-3 rounded-xl p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xl font-extrabold leading-tight text-[#1b1f2a]">
                      {item.name}
                    </h3>
                    {owned && (
                      <span className="flex items-center gap-1 text-xs font-bold text-[#0e8a7c]">
                        <Check className="h-3.5 w-3.5" />
                        {equipped ? 'Active' : 'Owned'}
                      </span>
                    )}
                    {!owned && item.category === 'supplements' && (
                      <Sparkles className="h-4 w-4 shrink-0" style={{ color: item.accent }} />
                    )}
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#1b1f2a]/72">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-sm font-bold tabular-nums text-[#1b1f2a]/65">
                    {item.price === 0 ? 'Free' : `$${item.price}`}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleAction(item)}
                    className={`flash-btn whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-bold ${btnBg}`}
                  >
                    {btnLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
