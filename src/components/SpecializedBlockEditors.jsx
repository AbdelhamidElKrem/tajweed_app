import { CheckCircle2, Circle, ImagePlus, Plus, Trash2 } from 'lucide-react';

function readImageAsResizedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير صالحة'));
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / (img.naturalWidth || maxW));
        const w = Math.round((img.naturalWidth || 400) * scale);
        const h = Math.round((img.naturalHeight || 300) * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function SpecializedBlockEditors({
  block,
  onChange,
  isSectionCompleted = false,
  activeHalqaName = '',
  onToggleSectionCompleted
}) {
  if (block.type === 'section_header') {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-3">
            <label className="block font-bold text-gray-700 mb-1">
              رقم الفقرة
            </label>
            <input
              type="number"
              min={1}
              value={block.section_number || ''}
              onChange={(e) =>
                onChange({
                  ...block,
                  section_number: e.target.value ? Number(e.target.value) : ''
                })
              }
              placeholder="1"
              className="w-full px-3 py-1.5 rounded-lg border border-cream-300 font-bold"
            />
          </div>

          <div className="sm:col-span-9">
            <label className="block font-bold text-gray-700 mb-1">
              وصف الفقرة وأهداف الحصة (اختياري)
            </label>
            <input
              type="text"
              value={block.subtitle || ''}
              onChange={(e) => onChange({ ...block, subtitle: e.target.value })}
              placeholder="مثال: أحكام الإظهار الحلقي والإدغام بغنة في حصة اليوم"
              className="w-full px-3 py-1.5 rounded-lg border border-cream-300"
            />
          </div>
        </div>

        {onToggleSectionCompleted && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5">
            <span className="font-bold text-emerald-950">
              متابعة شرح الفقرة {activeHalqaName ? `(${activeHalqaName})` : ''}:
            </span>
            <button
              type="button"
              onClick={() => onToggleSectionCompleted(block.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-extrabold border transition ${
                isSectionCompleted
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-gold-400 hover:bg-gold-500 text-emerald-950 border-gold-500'
              }`}
            >
              {isSectionCompleted ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>مشروحة للفوج الحالي ✓</span>
                </>
              ) : (
                <>
                  <Circle className="w-4 h-4" />
                  <span>تحديد كمشروحة للفوج الحالي ✓</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'structured_principles') {
    const principles = Array.isArray(block.principles) ? block.principles : [];
    return (
      <div className="space-y-3 text-xs">
        <input
          type="text"
          value={block.term_subtitle || ''}
          onChange={(e) =>
            onChange({ ...block, term_subtitle: e.target.value })
          }
          placeholder="وصف مختصر للمبحث أو المصطلح (اختياري)..."
          className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-emerald-900 mb-1">
              التعريف لغةً (اختياري)
            </label>
            <textarea
              rows={2}
              value={block.linguistic_def || ''}
              onChange={(e) =>
                onChange({ ...block, linguistic_def: e.target.value })
              }
              placeholder="المعنى اللغوي..."
              className="w-full px-3 py-2 rounded-xl border border-emerald-700/30 bg-emerald-50/30"
            />
          </div>
          <div>
            <label className="block font-bold text-gold-600 mb-1">
              التعريف اصطلاحاً (اختياري)
            </label>
            <textarea
              rows={2}
              value={block.technical_def || ''}
              onChange={(e) =>
                onChange({ ...block, technical_def: e.target.value })
              }
              placeholder="المعنى الاصطلاحي..."
              className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50"
            />
          </div>
        </div>

        <div className="space-y-2 bg-cream-50/70 border border-cream-300 rounded-xl p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={block.principles_title || ''}
              onChange={(e) =>
                onChange({ ...block, principles_title: e.target.value })
              }
              placeholder="عنوان القائمة المرقمة (مثال: المبادئ العشرة / مراتب القراءة)"
              className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white font-bold"
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  principles: [
                    ...principles,
                    { title: '', summary: '', details: '' }
                  ]
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-800 text-white font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>بند مرقم</span>
            </button>
          </div>

          {principles.map((pr, pIdx) => (
            <div
              key={pIdx}
              className="bg-white border border-cream-300 rounded-xl p-2.5 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-800 text-gold-300 font-extrabold flex items-center justify-center shrink-0">
                  {pIdx + 1}
                </span>
                <input
                  type="text"
                  value={pr.title || ''}
                  onChange={(e) => {
                    const next = [...principles];
                    next[pIdx] = { ...next[pIdx], title: e.target.value };
                    onChange({ ...block, principles: next });
                  }}
                  placeholder="عنوان البند (مثال: ١. الحدّ / مرتبة التحقيق)"
                  className="flex-1 px-2.5 py-1 rounded-lg border border-cream-300 font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      principles: principles.filter((_, i) => i !== pIdx)
                    })
                  }
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={pr.summary || ''}
                  onChange={(e) => {
                    const next = [...principles];
                    next[pIdx] = { ...next[pIdx], summary: e.target.value };
                    onChange({ ...block, principles: next });
                  }}
                  placeholder="ملخص سريع يظهر مباشرة..."
                  className="px-2.5 py-1.5 rounded-lg border border-cream-300"
                />
                <input
                  type="text"
                  value={pr.details || ''}
                  onChange={(e) => {
                    const next = [...principles];
                    next[pIdx] = { ...next[pIdx], details: e.target.value };
                    onChange({ ...block, principles: next });
                  }}
                  placeholder="تفاصيل إضافية عند التوسيع (اختياري)..."
                  className="px-2.5 py-1.5 rounded-lg border border-cream-300"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={block.mnemonic_phrase || ''}
            onChange={(e) =>
              onChange({ ...block, mnemonic_phrase: e.target.value })
            }
            placeholder="الجملة الجامعة (مثال: أخي هاك علماً حازه غير خاسر)"
            className="px-3 py-2 rounded-xl border border-cream-300"
          />
          <input
            type="text"
            value={(block.letters_or_badges || []).join('، ')}
            onChange={(e) =>
              onChange({
                ...block,
                letters_or_badges: e.target.value
                  .split(/[،,]/)
                  .map((s) => s.trim())
                  .filter(Boolean)
              })
            }
            placeholder="شارات الحروف/الشروط مفصولة بفاصلة «،»"
            className="px-3 py-2 rounded-xl border border-cream-300"
          />
        </div>
      </div>
    );
  }

  if (block.type === 'imam_biography') {
    const chain = Array.isArray(block.chain) ? block.chain : [];
    const imams = Array.isArray(block.imams) ? block.imams : [];
    return (
      <div className="space-y-3 text-xs">
        <div className="bg-cream-50 border border-cream-300 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-emerald-950">
              سلسلة السند المتصلة ({chain.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  chain: [...chain, { name: '', role_or_note: '' }]
                })
              }
              className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white font-bold"
            >
              + حلقة سند
            </button>
          </div>
          <div className="space-y-1.5">
            {chain.map((node, nIdx) => (
              <div key={nIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={node.name || ''}
                  onChange={(e) => {
                    const next = [...chain];
                    next[nIdx] = { ...next[nIdx], name: e.target.value };
                    onChange({ ...block, chain: next });
                  }}
                  placeholder="الاسم (مثال: الإمام نافع المدني)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white font-bold"
                />
                <input
                  type="text"
                  value={node.role_or_note || ''}
                  onChange={(e) => {
                    const next = [...chain];
                    next[nIdx] = {
                      ...next[nIdx],
                      role_or_note: e.target.value
                    };
                    onChange({ ...block, chain: next });
                  }}
                  placeholder="صفة/ملاحظة قصيرة"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      chain: chain.filter((_, i) => i !== nIdx)
                    })
                  }
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-cream-50 border border-cream-300 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-emerald-950">
              بطاقات تراجم الأئمة ({imams.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  imams: [
                    ...imams,
                    {
                      name: '',
                      birth_death: '',
                      teachers_students: '',
                      virtues: ''
                    }
                  ]
                })
              }
              className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white font-bold"
            >
              + ترجمة إمام
            </button>
          </div>
          {imams.map((im, iIdx) => (
            <div
              key={iIdx}
              className="bg-white border border-gold-400/50 rounded-xl p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={im.name || ''}
                  onChange={(e) => {
                    const next = [...imams];
                    next[iIdx] = { ...next[iIdx], name: e.target.value };
                    onChange({ ...block, imams: next });
                  }}
                  placeholder="اسم الإمام (مثال: الإمام ورش — عثمان بن سعيد)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-cream-300 font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      imams: imams.filter((_, i) => i !== iIdx)
                    })
                  }
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={im.birth_death || ''}
                  onChange={(e) => {
                    const next = [...imams];
                    next[iIdx] = { ...next[iIdx], birth_death: e.target.value };
                    onChange({ ...block, imams: next });
                  }}
                  placeholder="المولد والوفاة (مثال: 110هـ — 197هـ)"
                  className="px-2.5 py-1.5 rounded-lg border border-cream-300"
                />
                <input
                  type="text"
                  value={im.teachers_students || ''}
                  onChange={(e) => {
                    const next = [...imams];
                    next[iIdx] = {
                      ...next[iIdx],
                      teachers_students: e.target.value
                    };
                    onChange({ ...block, imams: next });
                  }}
                  placeholder="الشيوخ والتلاميذ"
                  className="px-2.5 py-1.5 rounded-lg border border-cream-300"
                />
              </div>
              <textarea
                rows={2}
                value={im.virtues || ''}
                onChange={(e) => {
                  const next = [...imams];
                  next[iIdx] = { ...next[iIdx], virtues: e.target.value };
                  onChange({ ...block, imams: next });
                }}
                placeholder="المناقب وأهم أصول قراءته..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-cream-300"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'concept_tree') {
    const branches = Array.isArray(block.branches) ? block.branches : [];
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={block.root_title || ''}
            onChange={(e) => onChange({ ...block, root_title: e.target.value })}
            placeholder="عنوان الجذر الرئيسي (مثال: الحروف النورانية ١٤ حرفاً)"
            className="px-3 py-2 rounded-xl border border-emerald-700/40 bg-emerald-50/40 font-bold"
          />
          <input
            type="text"
            value={block.root_subtitle || ''}
            onChange={(e) =>
              onChange({ ...block, root_subtitle: e.target.value })
            }
            placeholder="ضابط جامع أو توضيح الجذر (مثال: صِلْهُ سُحَيْراً مَنْ قَطَعَكَ)"
            className="px-3 py-2 rounded-xl border border-cream-300"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-700">
              فروع التشجير ({branches.length} — يُفضّل 2 إلى 4 فروع)
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  branches: [
                    ...branches,
                    { title: '', subtitle: '', badge: '', items: [] }
                  ]
                })
              }
              className="px-3 py-1 rounded-lg bg-emerald-800 text-white font-bold"
            >
              + إضافة فرع
            </button>
          </div>

          {branches.map((br, bIdx) => (
            <div
              key={bIdx}
              className="bg-cream-50 border border-cream-300 rounded-xl p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={br.title || ''}
                  onChange={(e) => {
                    const next = [...branches];
                    next[bIdx] = { ...next[bIdx], title: e.target.value };
                    onChange({ ...block, branches: next });
                  }}
                  placeholder={`عنوان الفرع ${bIdx + 1}`}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white font-bold"
                />
                <input
                  type="text"
                  value={br.badge || ''}
                  onChange={(e) => {
                    const next = [...branches];
                    next[bIdx] = { ...next[bIdx], badge: e.target.value };
                    onChange({ ...block, branches: next });
                  }}
                  placeholder="شارة (مثال: ٦ حركات)"
                  className="w-28 px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      branches: branches.filter((_, i) => i !== bIdx)
                    })
                  }
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={br.subtitle || ''}
                  onChange={(e) => {
                    const next = [...branches];
                    next[bIdx] = { ...next[bIdx], subtitle: e.target.value };
                    onChange({ ...block, branches: next });
                  }}
                  placeholder="شرح الفرع أو جملته الجامعة"
                  className="px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white"
                />
                <input
                  type="text"
                  value={(br.items || []).join('، ')}
                  onChange={(e) => {
                    const next = [...branches];
                    next[bIdx] = {
                      ...next[bIdx],
                      items: e.target.value
                        .split(/[،,]/)
                        .map((s) => s.trim())
                        .filter(Boolean)
                    };
                    onChange({ ...block, branches: next });
                  }}
                  placeholder="العناصر/الحروف مفصولة بفاصلة «،»"
                  className="px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'makhraj_card') {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={block.general_makhraj || ''}
            onChange={(e) =>
              onChange({ ...block, general_makhraj: e.target.value })
            }
            placeholder="المخرج العام (الحلق، اللسان، الشفتان...)"
            className="px-3 py-2 rounded-xl border border-cream-300 font-bold"
          />
          <input
            type="text"
            value={block.specific_makhraj || ''}
            onChange={(e) =>
              onChange({ ...block, specific_makhraj: e.target.value })
            }
            placeholder="المخرج الخاص الدقيق"
            className="px-3 py-2 rounded-xl border border-cream-300"
          />
          <input
            type="text"
            value={block.nickname || ''}
            onChange={(e) => onChange({ ...block, nickname: e.target.value })}
            placeholder="اللقب (لهوية، شجرية، ذلقية، نطعية، أسلية...)"
            className="px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-bold"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          <div className="sm:col-span-5">
            <input
              type="text"
              value={(block.letters || []).join('، ')}
              onChange={(e) =>
                onChange({
                  ...block,
                  letters: e.target.value
                    .split(/[،,]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                })
              }
              placeholder="الحروف الخارجة منه مفصولة بفاصلة «،»"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mushaf text-base"
            />
          </div>

          <div className="sm:col-span-5">
            <input
              type="text"
              dir="ltr"
              value={block.image_url || ''}
              onChange={(e) => onChange({ ...block, image_url: e.target.value })}
              placeholder="رابط صورة المخرج أو ارفع ملفاً"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 text-left"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>رفع صورة</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  try {
                    const dataUrl = await readImageAsResizedDataUrl(f);
                    onChange({ ...block, image_url: dataUrl });
                  } catch {
                    // ignore invalid image
                  }
                }}
              />
            </label>
          </div>
        </div>

        <textarea
          rows={2}
          value={block.articulation_note || ''}
          onChange={(e) =>
            onChange({ ...block, articulation_note: e.target.value })
          }
          placeholder="آلية النطق والصفات المصاحبة وتنبيهات الأداء..."
          className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/40"
        />
      </div>
    );
  }

  if (block.type === 'tahrirat_matrix') {
    const columns =
      Array.isArray(block.columns) && block.columns.length > 0
        ? block.columns
        : [
            'مد البدل',
            'ذوات الياء',
            'اللين المهموز / العارض',
            'الحكم والوجه المقروء به'
          ];
    const rows = Array.isArray(block.rows) ? block.rows : [];
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-8">
            <input
              type="text"
              value={block.ayah_example || ''}
              onChange={(e) =>
                onChange({ ...block, ayah_example: e.target.value })
              }
              placeholder="الآية التطبيقية برسم ورش..."
              className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-mushaf text-lg"
            />
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              value={block.allowed_ways_count || ''}
              onChange={(e) =>
                onChange({ ...block, allowed_ways_count: e.target.value })
              }
              placeholder="عدد الأوجه الجائزة (مثال: ٤ أوجه)"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {columns.map((cName, cIdx) => (
            <input
              key={cIdx}
              type="text"
              value={cName}
              onChange={(e) => {
                const next = [...columns];
                next[cIdx] = e.target.value;
                onChange({ ...block, columns: next });
              }}
              className="px-2.5 py-1.5 rounded-lg border border-cream-300 bg-cream-50 font-bold"
            />
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-700">
              الأوجه والتحريرات ({rows.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  rows: [
                    ...rows,
                    {
                      cells: columns.map(() => ''),
                      is_preferred: false,
                      note: ''
                    }
                  ]
                })
              }
              className="px-3 py-1 rounded-lg bg-emerald-800 text-white font-bold"
            >
              + إضافة وجه
            </button>
          </div>

          {rows.map((row, rIdx) => (
            <div
              key={rIdx}
              className="bg-cream-50 border border-cream-300 rounded-xl p-2.5 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                {columns.map((cName, cIdx) => (
                  <input
                    key={cIdx}
                    type="text"
                    value={row.cells?.[cIdx] || ''}
                    onChange={(e) => {
                      const nextRows = [...rows];
                      const nextCells = columns.map(
                        (_, ci) => row.cells?.[ci] || ''
                      );
                      nextCells[cIdx] = e.target.value;
                      nextRows[rIdx] = { ...row, cells: nextCells };
                      onChange({ ...block, rows: nextRows });
                    }}
                    placeholder={cName}
                    className="px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white"
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 font-bold text-emerald-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(row.is_preferred)}
                    onChange={(e) => {
                      const nextRows = [...rows];
                      nextRows[rIdx] = {
                        ...row,
                        is_preferred: e.target.checked
                      };
                      onChange({ ...block, rows: nextRows });
                    }}
                  />
                  <span>تمييز كـ «المقدم في الأداء ★»</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      rows: rows.filter((_, i) => i !== rIdx)
                    })
                  }
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <input
          type="text"
          value={block.preferred_summary || ''}
          onChange={(e) =>
            onChange({ ...block, preferred_summary: e.target.value })
          }
          placeholder="خلاصة الأداء والتقديم..."
          className="w-full px-3 py-2 rounded-xl border border-cream-300"
        />
      </div>
    );
  }

  if (block.type === 'quick_quiz') {
    const options =
      Array.isArray(block.options) && block.options.length > 0
        ? block.options
        : ['', ''];
    const correctIdx = Number(block.correct_index) || 0;

    return (
      <div className="space-y-3 text-xs">
        <div>
          <label className="block font-bold text-gray-700 mb-1">
            نص السؤال القصير (٢ إلى ٤ اختيارات)
          </label>
          <input
            type="text"
            value={block.question || ''}
            onChange={(e) => onChange({ ...block, question: e.target.value })}
            placeholder="مثال: ما مقدار المد المتصل عند ورش من طريق الأزرق؟"
            className="w-full px-3 py-2 rounded-xl border border-cream-300"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-950">
              الاختيارات ({options.length} / 4) — اختر الإجابة الصحيحة:
            </span>
            {options.length < 4 && (
              <button
                type="button"
                onClick={() =>
                  onChange({ ...block, options: [...options, ''] })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-bold border border-emerald-200"
              >
                <Plus className="w-3 h-3" />
                <span>إضافة خيار</span>
              </button>
            )}
          </div>

          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="radio"
                name={`qq_${block.id}`}
                checked={correctIdx === idx}
                onChange={() => onChange({ ...block, correct_index: idx })}
                title="تحديد كإجابة صحيحة"
              />
              <input
                type="text"
                value={opt}
                onChange={(e) => {
                  const next = [...options];
                  next[idx] = e.target.value;
                  onChange({ ...block, options: next });
                }}
                placeholder={`الخيار ${idx + 1}`}
                className="flex-1 px-3 py-1.5 rounded-lg border border-cream-300 bg-white"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = options.filter((_, i) => i !== idx);
                    onChange({
                      ...block,
                      options: next,
                      correct_index:
                        correctIdx >= next.length ? 0 : correctIdx
                    });
                  }}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">
            توضيح الإجابة الصحيحة (يظهر عند اختيار الطالب)
          </label>
          <textarea
            rows={2}
            value={block.explanation || ''}
            onChange={(e) =>
              onChange({ ...block, explanation: e.target.value })
            }
            placeholder="توضيح موجز للقاعدة..."
            className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50"
          />
        </div>
      </div>
    );
  }

  if (block.type === 'opening_hadith') {
    const takeaways = Array.isArray(block.takeaways) ? block.takeaways : [];
    return (
      <div className="space-y-3 text-xs">
        <div>
          <label className="block font-bold text-gray-700 mb-1">
            نص الحديث النبوي أو الأثر (بتشكيل واضح)
          </label>
          <textarea
            rows={3}
            value={block.hadith_text || ''}
            onChange={(e) =>
              onChange({ ...block, hadith_text: e.target.value })
            }
            placeholder="مثال: خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ..."
            className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-quran text-lg"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">
            الراوي والمصدر (مثال: رواه البخاري عن عثمان بن عفان رضي الله عنه)
          </label>
          <input
            type="text"
            value={block.narrator_source || ''}
            onChange={(e) =>
              onChange({ ...block, narrator_source: e.target.value })
            }
            placeholder="المصدر والراوي..."
            className="w-full px-3 py-2 rounded-xl border border-cream-300"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-950">
              الفوائد التربوية ({takeaways.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({ ...block, takeaways: [...takeaways, ''] })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-bold border border-emerald-200"
            >
              <Plus className="w-3 h-3" />
              <span>إضافة فائدة</span>
            </button>
          </div>

          {takeaways.map((pt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={pt}
                onChange={(e) => {
                  const next = [...takeaways];
                  next[idx] = e.target.value;
                  onChange({ ...block, takeaways: next });
                }}
                placeholder={`الفائدة التربوية ${idx + 1}`}
                className="flex-1 px-3 py-1.5 rounded-lg border border-cream-300 bg-white"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    takeaways: takeaways.filter((_, i) => i !== idx)
                  })
                }
                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
