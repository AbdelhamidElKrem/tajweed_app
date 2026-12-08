import { findWordIndexInAyah } from '../utils/warshHelper';

/**
 * الدروس التمهيدية الثمانية المعتمدة على النص الحقيقي لرواية ورش من warsh_quran.json
 */
export function buildStarterLessons() {
  return [
    {
      title: '١. لماذا نتعلم التجويد؟',
      description: 'مقدمة تمهيدية في أهمية التجويد وصون اللسان عند تلاوة كتاب الله برواية ورش عن نافع.',
      order_index: 1,
      is_published: true,
      blocks: [
        {
          id: 'b1-cards',
          type: 'reveal_cards',
          title: 'مبادئ التجويد الأساسية',
          subtitle: 'اضغط على كل بطاقة للكشف عن الإجابة',
          cards: [
            {
              front: 'ما هو تعريف التجويد؟',
              back: 'إعطاء كل حرف حقه ومستحقه من المخرج والصفات والمدود والغنة، كما نُقل متواتراً عن النبي ﷺ.'
            },
            {
              front: 'لماذا نلتزم برواية ورش عن نافع؟',
              back: 'هي الرواية المعتمدة في المغرب العربي ولها أصول دقيقة في نقل الحركة، والتقليل (الإمالة)، والبدل، وتغليظ اللامات، وترقيق الراءات.'
            },
            {
              front: 'ما حكم تعلم التجويد العملي؟',
              back: 'تطبيق الأحكام الظاهرة التي يخلّ تركها بالمعنى أو الإعراب واجب شرعاً على كل قارئ.'
            },
            {
              front: 'كيف أتقن التلاوة بسرعة؟',
              back: 'بالسماع المتقن لمقرئ مجوّد (مثل الشيخ عمر القزابري)، ثم العرض والمشافهة على الأستاذ وتصحيح الأخطاء.'
            }
          ]
        },
        {
          id: 'b1-quiz',
          type: 'interactive_quiz',
          quiz_type: 'mcq',
          title: 'اختبر فهمك',
          question: 'ما هي الغاية الأولى من علم التجويد؟',
          options: [
            'تحسين الصوت بالغناء والتطريب فقط',
            'صون اللسان عن الخطأ في كتاب الله وإخراج الحروف من مخارجها',
            'حفظ أسماء السور وأرقامها'
          ],
          correct_index: 1,
          explanation: 'التجويد يهدف إلى صون اللسان عن اللحن الجلي والخفي في تلاوة القرآن الكريم.'
        }
      ]
    },
    {
      title: '٢. مفاتيح قراءة المصحف برواية ورش',
      description: 'التعرف على علامات الضبط الخاصة برواية ورش: نقل الحركة، المد المشبع، والتقليل.',
      order_index: 2,
      is_published: true,
      blocks: [
        {
          id: 'b2-annotated',
          type: 'annotated_verses',
          title: 'تشريح آيات من سورة الأعلى والضحى برواية ورش',
          surah_number: 87,
          from_ayah: 4,
          to_ayah: 14,
          target_words: [
            {
              ayah: 5,
              word_index: findWordIndexInAyah(87, 5, 'غثاء'),
              badge: 'مد متصل مشبع',
              color: '#2563EB',
              title: 'المد المشبع (6 حركات)',
              explanation: 'يمد ورش المد المتصل والمد المنفصل بمقدار ست حركات إشباعاً.'
            },
            {
              ayah: 5,
              word_index: findWordIndexInAyah(87, 5, 'احوي'),
              badge: 'نقل الحركة + تقليل',
              color: '#7C3AED',
              title: 'نقل حركة الهمزة (غُثَاءً اَحْوَىٰ)',
              explanation: 'تُنقل فتحة الهمزة في «أحوى» إلى نون التنوين الساكنة قبلها وتُحذف الهمزة.'
            },
            {
              ayah: 14,
              word_index: findWordIndexInAyah(87, 14, 'قد'),
              badge: 'نقل حركة الهمزة',
              color: '#D97706',
              title: 'قَدَ اَفْلَحَ',
              explanation: 'في رواية ورش تُنقل فتحة الهمزة من «أفلح» إلى الدال الساكنة في «قد» فتُقرأ الدال مفتوحةً.'
            }
          ]
        },
        {
          id: 'b2-quiz',
          type: 'interactive_quiz',
          quiz_type: 'mcq',
          title: 'سؤال ضبط ورش',
          question: 'ما مقدار المد المتصل والمنفصل في رواية ورش عن نافع من طريق الأزرق؟',
          options: [
            'حركتان فقط',
            'أربع حركات',
            'ست حركات (إشباع)'
          ],
          correct_index: 2,
          explanation: 'طريق الأزرق عن ورش يلتزم بالإشباع (6 حركات) في المد المتصل والمنفصل.'
        }
      ]
    },
    {
      title: '٣. فقه الوقف (الوصل ⇄ الوقف)',
      description: 'القاعدة الذهبية: العرب لا تبدأ بساكن ولا تقف على متحرك، مع محاكاة التحولات الثلاثة.',
      order_index: 3,
      is_published: true,
      blocks: [
        {
          id: 'b3-sim',
          type: 'stopping_simulator',
          title: 'محاكي التحول من الوصل إلى الوقف (سورة القارعة)',
          surah_number: 101,
          from_ayah: 1,
          to_ayah: 5,
          target_words: [
            {
              ayah: 1,
              word_index: findWordIndexInAyah(101, 1, 'القارعة'),
              wasl_form: 'الْقَارِعَةُ',
              waqf_form: 'الْقَارِعَهْ',
              rule_label: 'الوقف على التاء المربوطة بالهاء',
              explanation: 'كل تاء مربوطة متحركة في الوصل تُبدل عند الوقف هاءً ساكنة.'
            },
            {
              ayah: 3,
              word_index: findWordIndexInAyah(101, 3, 'المبثوث'),
              wasl_form: 'الْمَبْثُوثِ',
              waqf_form: 'الْمَبْثُوثْ',
              rule_label: 'الوقف على المتحرك بالسكون',
              explanation: 'تُسكن الثاء المكسورة عند الوقف مع مد عارض للسكون.'
            }
          ]
        },
        {
          id: 'b3-cards',
          type: 'reveal_cards',
          title: 'الأنواع الثلاثة للوقف الصحيح',
          cards: [
            {
              front: '١. الوقف على الحرف المتحرك',
              back: 'يُسكن الحرف الأخير تماماً عند الوقف، مثل: الْعَالَمِينَ ⬅ الْعَالَمِينْ.'
            },
            {
              front: '٢. الوقف على التاء المربوطة',
              back: 'تتحول التاء المربوطة إلى هاء ساكنة، مثل: الْقَارِعَةُ ⬅ الْقَارِعَهْ.'
            },
            {
              front: '٣. مد العوض في التنوين المنصوب',
              back: 'يُبدل تنوين الفتح ألفاً بمقدار حركتين عند الوقف، مثل: غُثَاءً ⬅ غُثَاءَا / أَفْوَاجاً ⬅ أَفْوَاجَا.'
            }
          ]
        }
      ]
    },
    {
      title: '٤. النون والميم المشددتان (الغنة) — سورة الناس',
      description: 'التجربة الحسية لمخرج الغنة من الخيشوم مع تطبيق عملي على كامل سورة الناس.',
      order_index: 4,
      is_published: true,
      blocks: [
        {
          id: 'b4-cards',
          type: 'reveal_cards',
          title: 'التجربة العملية لاكتشاف مخرج الغنة',
          cards: [
            {
              front: 'الخطوة ١: أغلق أنفك وانطق (ن / م)',
              back: 'ستلاحظ فوراً اختناق الصوت وانقطاعه لأن مخرج الغنة هو الخيشوم (أعلى الأنف).'
            },
            {
              front: 'الخطوة ٢: أغلق فمك وانطق (ن / م)',
              back: 'يخرج صوت رنين واضح من الأنف؛ هذا الرنين هو الغنّة.'
            },
            {
              front: 'القاعدة الذهبية للتشديد',
              back: 'كل نون مشددة (نّ) أو ميم مشددة (مّ) تغنّ بمقدار حركتين كاملتين وصلاً ووقفاً.'
            }
          ]
        },
        {
          id: 'b4-lab',
          type: 'surah_discovery_lab',
          title: 'مختبر سورة الناس: استخرج كل نون مشددة',
          surah_number: 114,
          from_ayah: 1,
          to_ayah: 6,
          instruction: 'انقر على جميع الكلمات التي تحتوي على نون مشددة (نّ) بغنة كاملة',
          target_words: [
            { ayah: 1, word_index: findWordIndexInAyah(114, 1, 'الناس') },
            { ayah: 2, word_index: findWordIndexInAyah(114, 2, 'الناس') },
            { ayah: 3, word_index: findWordIndexInAyah(114, 3, 'الناس') },
            { ayah: 4, word_index: findWordIndexInAyah(114, 4, 'الخناس') },
            { ayah: 6, word_index: findWordIndexInAyah(114, 6, 'الجنة') },
            { ayah: 6, word_index: findWordIndexInAyah(114, 6, 'والناس') }
          ]
        }
      ]
    },
    {
      title: '٥. القلقلة (قُطْبُ جَدٍّ) في الفلق والإخلاص',
      description: 'التعرف على حروف القلقلة الخمسة والفرق بين القلقلة الصغرى والكبرى.',
      order_index: 5,
      is_published: true,
      blocks: [
        {
          id: 'b5-lab',
          type: 'surah_discovery_lab',
          title: 'تطبيق القلقلة في سورة الفلق',
          surah_number: 113,
          from_ayah: 1,
          to_ayah: 5,
          instruction: 'حدد أواخر الآيات التي تتحقق فيها القلقلة الكبرى عند الوقف',
          target_words: [
            { ayah: 1, word_index: findWordIndexInAyah(113, 1, 'الفلق') },
            { ayah: 2, word_index: findWordIndexInAyah(113, 2, 'خلق') },
            { ayah: 3, word_index: findWordIndexInAyah(113, 3, 'وقب') },
            { ayah: 4, word_index: findWordIndexInAyah(113, 4, 'العقد') },
            { ayah: 5, word_index: findWordIndexInAyah(113, 5, 'حسد') }
          ]
        },
        {
          id: 'b5-board',
          type: 'multi_rule_board',
          title: 'سورة الإخلاص — لوحة القلقلة',
          surah_number: 112,
          from_ayah: 1,
          to_ayah: 4,
          target_words: [
            { ayah: 1, word_index: findWordIndexInAyah(112, 1, 'احد'), rule_id: 'qalqalah' },
            { ayah: 2, word_index: findWordIndexInAyah(112, 2, 'الصمد'), rule_id: 'qalqalah' },
            { ayah: 3, word_index: findWordIndexInAyah(112, 3, 'يلد'), rule_id: 'qalqalah' },
            { ayah: 3, word_index: findWordIndexInAyah(112, 3, 'يولد'), rule_id: 'qalqalah' },
            { ayah: 4, word_index: findWordIndexInAyah(112, 4, 'احد'), rule_id: 'qalqalah' }
          ]
        }
      ]
    },
    {
      title: '٦. تصحيح مخارج شائعة الخطأ (اللثوية + الجيم)',
      description: 'ضبط إخراج الحروف اللثوية (ث، ذ، ظ) وحرف الجيم الشديد المجهور.',
      order_index: 6,
      is_published: true,
      blocks: [
        {
          id: 'b6-cards',
          type: 'reveal_cards',
          title: 'تنبيهات المخارج الشائعة',
          cards: [
            {
              front: 'الحروف اللثوية (ث، ذ، ظ)',
              back: 'يُخرج طرف اللسان قليلاً مع أطراف الثنايا العليا، لكي لا تلتبس بالسين والزاي.'
            },
            {
              front: 'حرف الجيم (ج)',
              back: 'حرف شديد مجهور ينحبس فيه الصوت والنفس؛ يجب تجنب نطقه رخواً مثل الجيم الفرنسية (J).'
            }
          ]
        },
        {
          id: 'b6-annotated',
          type: 'annotated_verses',
          title: 'شواهد من سورة الغاشية',
          surah_number: 88,
          from_ayah: 11,
          to_ayah: 13,
          target_words: [
            {
              ayah: 12,
              word_index: findWordIndexInAyah(88, 12, 'جارية'),
              badge: 'حرف الجيم',
              color: '#DC2626',
              title: 'جَارِيَةٌ — ضبط الشدة في الجيم',
              explanation: 'انحباس الصوت عند وسط اللسان مع الحنك الأعلى دون تفشٍّ أو رخاوة.'
            }
          ]
        }
      ]
    },
    {
      title: '٧. أحكام النون الساكنة والتنوين (من الحزب 60)',
      description: 'الإظهار والإدغام والإقلاب والإخفاء مع شواهد عملية من سورة الغاشية وسورة البلد.',
      order_index: 7,
      is_published: true,
      blocks: [
        {
          id: 'b7-annotated',
          type: 'annotated_verses',
          title: 'شواهد أحكام التنوين في سورة البينة',
          surah_number: 98,
          from_ayah: 1,
          to_ayah: 3,
          target_words: [
            {
              ayah: 2,
              word_index: findWordIndexInAyah(98, 2, 'رسول'),
              badge: 'إدغام بغنة',
              color: '#065F46',
              title: 'رَسُولٞ مِّنَ اَ۬للَّهِ',
              explanation: 'رَسُولٌ مِّنَ اللَّهِ: إدغام التنوين في الميم بغنة كاملة بمقدار حركتين، وتفخيم الراء لأنها مفتوحة.'
            },
            {
              ayah: 2,
              word_index: findWordIndexInAyah(98, 2, 'صحفا'),
              badge: 'إدغام بغنة',
              color: '#0D9488',
              title: 'صُحُفاٗ مُّطَهَّرَةٗ',
              explanation: 'صُحُفاً مُّطَهَّرَةً: إدغام التنوين في الميم بغنة كاملة بمقدار حركتين، وتفخيم الراء المفتوحة في «مُطَهَّرَةً».'
            },
            {
              ayah: 3,
              word_index: findWordIndexInAyah(98, 3, 'كتب'),
              badge: 'إخفاء حقيقي',
              color: '#D97706',
              title: 'كُتُبٞ قَيِّمَةٞ',
              explanation: 'كُتُبٌ قَيِّمَةٌ: إخفاء حقيقي للتنوين عند القاف مع تفخيم الغنة بمقدار حركتين.'
            }
          ]
        },
        {
          id: 'b7-board',
          type: 'multi_rule_board',
          title: 'أحكام النون والتنوين في سورة البلد',
          surah_number: 90,
          from_ayah: 1,
          to_ayah: 6,
          target_words: [
            { ayah: 3, word_index: findWordIndexInAyah(90, 3, 'ووالد'), rule_id: 'ghunnah' },
            { ayah: 5, word_index: findWordIndexInAyah(90, 5, 'ان'), rule_id: 'ghunnah' },
            { ayah: 6, word_index: findWordIndexInAyah(90, 6, 'مالا'), rule_id: 'ghunnah' }
          ]
        },
        {
          id: 'b7-quiz',
          type: 'interactive_quiz',
          quiz_type: 'extraction',
          title: 'تمرين استخراج عملي',
          question: 'استخرج الكلمات التي تحتوي على حرف قلقلة موقوف عليه في سورة الإخلاص (الآيات 1-3):',
          surah_number: 112,
          from_ayah: 1,
          to_ayah: 3,
          target_words: [
            { ayah: 1, word_index: findWordIndexInAyah(112, 1, 'احد') },
            { ayah: 2, word_index: findWordIndexInAyah(112, 2, 'الصمد') },
            { ayah: 3, word_index: findWordIndexInAyah(112, 3, 'يلد') },
            { ayah: 3, word_index: findWordIndexInAyah(112, 3, 'يولد') }
          ]
        }
      ]
    },
    {
      title: '٨. المدود والإمالة (التقليل) في سورة الضحى',
      description: 'تطبيق المد المشبع والتقليل في ذوات الياء ورؤوس الآي على سورة الضحى كاملة.',
      order_index: 8,
      is_published: true,
      blocks: [
        {
          id: 'b8-board',
          type: 'multi_rule_board',
          title: 'تلوين التقليل والمد المشبع في سورة الضحى',
          surah_number: 93,
          from_ayah: 1,
          to_ayah: 11,
          target_words: [
            { ayah: 1, word_index: findWordIndexInAyah(93, 1, 'والضحى'), rule_id: 'imalah' },
            { ayah: 2, word_index: findWordIndexInAyah(93, 2, 'سجى'), rule_id: 'imalah' },
            { ayah: 3, word_index: findWordIndexInAyah(93, 3, 'قلى'), rule_id: 'imalah' },
            { ayah: 4, word_index: findWordIndexInAyah(93, 4, 'الاولى'), rule_id: 'imalah' },
            { ayah: 5, word_index: findWordIndexInAyah(93, 5, 'فترضى'), rule_id: 'imalah' },
            { ayah: 7, word_index: findWordIndexInAyah(93, 7, 'ضالا'), rule_id: 'madd' },
            { ayah: 7, word_index: findWordIndexInAyah(93, 7, 'فهدى'), rule_id: 'imalah' },
            { ayah: 8, word_index: findWordIndexInAyah(93, 8, 'عائلا'), rule_id: 'madd' },
            { ayah: 8, word_index: findWordIndexInAyah(93, 8, 'فاغنى'), rule_id: 'imalah' },
            { ayah: 10, word_index: findWordIndexInAyah(93, 10, 'السائل'), rule_id: 'madd' }
          ]
        },
        {
          id: 'b8-quiz',
          type: 'interactive_quiz',
          quiz_type: 'mcq',
          title: 'سؤال ختامي',
          question: 'كيف يقرأ ورش رؤوس الآي في سورة الضحى (وَالضُّحَىٰ، سَجَىٰ، قَلَىٰ)؟',
          options: [
            'بالفتح الخالص',
            'بالتقليل (بين الفتح والإمالة الكبرى)',
            'بالإمالة الكبرى الخالصة'
          ],
          correct_index: 1,
          explanation: 'يقرأ ورش رؤوس الآي في السور العشر ومنها سورة الضحى بالتقليل قولا واحداً.'
        }
      ]
    }
  ];
}
