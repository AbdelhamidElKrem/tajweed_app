import { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

export default function RevealCardsBlock({ block }) {
  const [openIndices, setOpenIndices] = useState({});
  const cards = block.cards || [];

  function toggleCard(idx) {
    setOpenIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  function revealAll() {
    const allOpen = {};
    cards.forEach((_, idx) => {
      allOpen[idx] = true;
    });
    setOpenIndices(allOpen);
  }

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div>
          <h4 className="text-base sm:text-lg font-extrabold text-emerald-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-gold-600" />
            <span>{block.title || 'مفاهيم أساسية'}</span>
          </h4>
          {block.subtitle && (
            <p className="text-xs text-gray-600 mt-0.5">{block.subtitle}</p>
          )}
        </div>

        <button
          type="button"
          onClick={revealAll}
          className="px-3 py-1 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-900 text-xs font-bold border border-cream-300 transition"
        >
          كشف جميع البطاقات
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {cards.map((card, idx) => {
          const isOpen = Boolean(openIndices[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleCard(idx)}
              className={`text-right rounded-2xl border-2 p-4 transition-all ${
                isOpen
                  ? 'border-emerald-800 bg-cream-50/70 ring-2 ring-gold-400/30'
                  : 'border-cream-300 bg-white hover:border-emerald-800/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-xl bg-emerald-800 text-gold-400 flex items-center justify-center text-xs font-extrabold shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-sm text-emerald-950">
                    {card.front}
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-emerald-800 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                )}
              </div>

              {isOpen ? (
                <div className="mt-3 pt-3 border-t border-cream-200 text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {card.back}
                </div>
              ) : (
                <div className="mt-2 text-[11px] font-bold text-gold-600">
                  اضغط للكشف عن القاعدة
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
