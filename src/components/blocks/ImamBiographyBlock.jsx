import { ArrowLeft, Award, BookOpen, Calendar, GraduationCap, Link2 } from 'lucide-react';

export default function ImamBiographyBlock({ block, isPresentation = false }) {
  const chain = Array.isArray(block.chain) ? block.chain : [];
  const imams = Array.isArray(block.imams) ? block.imams : [];

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm space-y-5 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 border border-gold-400/60 flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'سلسلة السند المتصلة وتراجم الأئمة'}
            </h4>
            {block.subtitle && (
              <p className="text-xs sm:text-sm text-gray-600">{block.subtitle}</p>
            )}
          </div>
        </div>

        <span className="px-3 py-1 rounded-xl bg-amber-100 text-emerald-950 border border-gold-400/50 text-xs font-extrabold">
          تراجم الأئمة والسند
        </span>
      </div>

      {/* سلسلة السند المتصلة */}
      {chain.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-2 border-gold-400/60 p-4 sm:p-5 space-y-3">
          <div className="text-xs font-extrabold text-gold-300 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            <span>سلسلة السند القرآني المتصلة:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {chain.map((node, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="rounded-xl bg-emerald-950/80 border border-gold-400/50 px-3 py-2 text-center shadow-sm">
                  <div
                    className={`font-extrabold text-gold-300 ${
                      isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {node.name}
                  </div>
                  {node.role_or_note && (
                    <div className="text-[10px] sm:text-[11px] text-emerald-100/80 mt-0.5">
                      {node.role_or_note}
                    </div>
                  )}
                </div>
                {idx < chain.length - 1 && (
                  <ArrowLeft className="w-4 h-4 text-gold-400 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* بطاقات تراجم الأئمة */}
      {imams.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {imams.map((imam, idx) => (
            <div
              key={idx}
              className="rounded-2xl border-2 border-gold-400/60 bg-cream-50/70 p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-cream-300 pb-2">
                  <h5
                    className={`font-extrabold text-emerald-950 ${
                      isPresentation ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                    }`}
                  >
                    {imam.name}
                  </h5>
                  <span className="w-7 h-7 rounded-xl bg-emerald-800 text-gold-300 text-xs font-extrabold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                </div>

                {imam.birth_death && (
                  <div className="flex items-start gap-1.5 text-xs text-gray-700">
                    <Calendar className="w-3.5 h-3.5 text-gold-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-emerald-950">
                        المولد والوفاة:{' '}
                      </span>
                      <span>{imam.birth_death}</span>
                    </div>
                  </div>
                )}

                {imam.teachers_students && (
                  <div className="flex items-start gap-1.5 text-xs text-gray-700">
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-800 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-emerald-950">
                        الشيوخ والتلاميذ:{' '}
                      </span>
                      <span>{imam.teachers_students}</span>
                    </div>
                  </div>
                )}

                {imam.virtues && (
                  <div className="flex items-start gap-1.5 text-xs text-gray-700 bg-white border border-cream-300 rounded-xl p-2.5 leading-relaxed">
                    <Award className="w-3.5 h-3.5 text-gold-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-emerald-950">
                        المناقب والمنهج:{' '}
                      </span>
                      <span>{imam.virtues}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
