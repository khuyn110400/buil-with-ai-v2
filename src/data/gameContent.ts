import { CraftTrial, KnowledgeItem, Scene, Ending } from '../types';

export const CRAFT_TRIALS: Record<string, CraftTrial> = {
  lang_sinh: {
    id: 'lang_sinh',
    name: 'In Dập Mộc Bản Làng Sình',
    villageName: 'Làng Sình (Lại Ân), Phú Vang, Huế',
    gestureRequired: 'Open_Palm',
    gestureNameVi: '✋ Xoè bàn tay ấn phẳng',
    gestureDescription: 'Xoè rộng lòng bàn tay và di chuyển ấn xuống như đang ép mộc bản gỗ lên giấy điệp.',
    holdRequiredMs: 6000,
    description: 'Nghề in mộc bản dân gian làng Sình có hơn 400 năm lịch sử. Người thợ dùng khuôn gỗ thị khắc chìm, quét mực tàu lên rồi ấn phẳng tờ giấy điệp óng ánh vỏ điệp biển.',
    culturalLore: 'Tranh làng Sình không chỉ để trang trí mà còn mang ý nghĩa tâm linh cầu bình an cho gia đạo trong các lễ cúng Huế.',
    bgGradient: 'from-amber-950 via-stone-900 to-amber-900',
    accentColor: '#d97706',
    attentionBeats: [
      {
        id: 'beat_lang_sinh_1',
        triggerTimeMs: 2500,
        fatherSignTitle: 'Bàn tay ba thoáng run nhẹ',
        fatherSignDescription: 'Mộc bản trong tay ba bị trượt một chút khiến vệt mực đen nhoè ra mép giấy điệp. Ba vội lấy khăn tay lau mồ hôi trên trán.',
        choices: [
          {
            label: 'Nắm lấy bàn tay run của ba & giúp ba giữ mộc bản',
            attentionGranted: 25,
            knowledgeIdUnlocked: 'k_hand_tremor',
            fatherReaction: 'Ba giật mình nhẹ, nhìn bàn tay con đang giữ lấy tay ba... "Cảm ơn con, dạo này tay ba không hiểu sao cứ run run..."'
          },
          {
            label: 'Hỏi: "Ba ơi, ba mỏi tay ạ? Cứ từ từ làm thôi ba."',
            attentionGranted: 15,
            knowledgeIdUnlocked: 'k_father_fatigue',
            fatherReaction: 'Ba mỉm cười xoa đầu con: "Ba không sao, được đi cùng con gái là ba vui lắm rồi."'
          },
          {
            label: 'Tập trung làm tiếp cho xong tranh',
            attentionGranted: 0,
            fatherReaction: 'Ba thầm thở dài nhẹ, cố nép tay vào vạt áo để con không thấy run.'
          }
        ]
      }
    ]
  },
  thanh_tien: {
    id: 'thanh_tien',
    name: 'Vê Cánh Hoa Giấy Thanh Tiên',
    villageName: 'Làng hoa giấy Thanh Tiên, Phú Vang, Huế',
    gestureRequired: 'Victory',
    gestureNameVi: '✌️ Chắp hai ngón tay vê cánh hoa',
    gestureDescription: 'Giơ hai ngón tay ✌️ và nhấp nhô nhịp nhàng như động tác uốn nếp giấy làm cánh hoa sen, hoa cúc.',
    holdRequiredMs: 7000,
    description: 'Hoa giấy Thanh Tiên ra đời hơn 300 năm trước để dâng cúng tổ tiên trong tiết trời xứ Huế mưa rây khắc nghiệt làm hoa tươi chóng tàn.',
    culturalLore: 'Mỗi bông hoa giấy chắp nối từ ngũ hành màu sắc: đỏ, vàng, lục, hồng, lam, gửi gắm tấm lòng thành kính của con cháu hướng về cội nguồn.',
    bgGradient: 'from-rose-950 via-stone-900 to-pink-950',
    accentColor: '#ec4899',
    attentionBeats: [
      {
        id: 'beat_thanh_tien_1',
        triggerTimeMs: 3000,
        fatherSignTitle: 'Ba lóng ngóng nếp gấp & hơi thở dốc',
        fatherSignDescription: 'Ba cố uốn đài hoa sen bằng giấy hồng nhưng ngón tay vụng về không nếp nổi. Ba đưa tay xoa lồng ngực gầy.',
        choices: [
          {
            label: 'Đỡ lấy cành hoa từ tay ba: "Để con gấp cùng ba nhé"',
            attentionGranted: 30,
            knowledgeIdUnlocked: 'k_chest_tightness',
            fatherReaction: 'Ba nhìn bông hoa giấy trên tay hai cha con: "Hoa giấy này để tết này dâng lên bàn thờ mạ con... Ba chỉ sợ mai này ba vắng mặt..."'
          },
          {
            label: 'Rót cho ba ly nước chè xanh Huế nóng ấm',
            attentionGranted: 20,
            knowledgeIdUnlocked: 'k_tea_moment',
            fatherReaction: 'Ba nhấp ngụm chè xanh ấm nóng, mắt đượm buồn nhìn Dòng Hương lặng lẽ trôi ngoài hiên.'
          },
          {
            label: 'Chỉ dẫn ba làm theo đúng mẫu',
            attentionGranted: 5,
            fatherReaction: 'Ba gật đầu gượng gạo, nhắm mắt lại nghỉ vài giây.'
          }
        ]
      }
    ]
  },
  keo_cau: {
    id: 'keo_cau',
    name: 'Xẻ Miếng Kẹo Cau Huế',
    villageName: 'Góc bến đò sông Hương, Huế',
    gestureRequired: 'Pointing',
    gestureNameVi: '☝️ Chỉ ngón tay xẻ / cắt miếng kẹo',
    gestureDescription: 'Giơ ngón trỏ ☝️ di chuyển vệt ngang để xẻ đường mủ kẹo cau ngọt ngào màu hổ泊.',
    holdRequiredMs: 6000,
    description: 'Kẹo cau là món quà quê bình dị xứ Huế. Phần trong làm bằng đường đun dẻo màu vàng như ruột cau, phần ngoài bọc bột trắng như vỏ cau.',
    culturalLore: 'Kẹo cau ngậm vào lưỡi tan dần vị ngọt thanh, thức quà gắn liền với ký ức tuổi thơ của biết bao thế hệ người Huế.',
    bgGradient: 'from-yellow-950 via-stone-900 to-amber-950',
    accentColor: '#eab308',
    attentionBeats: [
      {
        id: 'beat_keo_cau_1',
        triggerTimeMs: 2500,
        fatherSignTitle: 'Ba phải ngồi xuống ghế mây vì choáng váng',
        fatherSignDescription: 'Vừa bước đến gánh kẹo cau bên bến sông, chân ba bỗng xơ xẩy vướng bậc đá. Ba bám vào cây phượng già, thở hụt hơi.',
        choices: [
          {
            label: 'Đến tựa vai ba, dìu ba ngồi xuống ghế mây nghỉ',
            attentionGranted: 25,
            knowledgeIdUnlocked: 'k_dizziness_sign',
            fatherReaction: 'Ba vịn nhẹ vai con, giọng thào thào: "Mắt ba vừa tối sầm lại một chút... Cảm ơn con gái xẻ cho ba miếng kẹo ngọt này."'
          },
          {
            label: 'Mua ngay một gói kẹo cau đưa ba ngậm cho đỡ hạ đường huyết',
            attentionGranted: 20,
            knowledgeIdUnlocked: 'k_sweet_memory',
            fatherReaction: 'Vị ngọt kẹo cau đọng trên môi ba. Ba mỉm cười: "Nhớ ngày xưa mạ con toàn mua kẹo này dỗ con nín khóc..."'
          },
          {
            label: 'Nói: "Ba đi đứng cẩn thận chứ!"',
            attentionGranted: 0,
            fatherReaction: 'Ba gật đầu xin lỗi nhẹ nhàng: "Ừ, ba sơ ý quá..."'
          }
        ]
      }
    ]
  },
  thuy_xuan: {
    id: 'thuy_xuan',
    name: 'Se Hương Trầm Thủy Xuân',
    villageName: 'Làng Hương Thủy Xuân, Huế',
    gestureRequired: 'Closed_Fist',
    gestureNameVi: '✊ Nắm tay se chấu hương trầm',
    gestureDescription: 'Nắm chặt bàn tay ✊ và lăn tròn để chấu trầm bọc đều quanh chân tăm hương xòe hoa rực rỡ.',
    holdRequiredMs: 7000,
    description: 'Làng hương Thủy Xuân nằm dưới chân đồi Vọng Cảnh. Mùi hương trầm quế thơm ngát đan xen những chùm tăm hương xòe như bông hoa rực rỡ.',
    culturalLore: 'Hương trầm Huế là nhịp cầu kết nối cõi thực và cõi nhớ, thắp lên để sưởi ấm không gian tâm linh.',
    bgGradient: 'from-emerald-950 via-stone-900 to-teal-950',
    accentColor: '#10b981',
    attentionBeats: [
      {
        id: 'beat_thuy_xuan_1',
        triggerTimeMs: 3000,
        fatherSignTitle: 'Ba ngập ngừng quên từ khi kể chuyện mạ',
        fatherSignDescription: 'Mùi hương trầm phả nhẹ trong gió. Ba đang kể chuyện ngày xưa đưa mạ về đây chọn hương thì ngập ngừng, tay xoa thái dương lúng túng.',
        choices: [
          {
            label: 'Nhắc lại tên mạ nhẹ nhàng & ôm lấy cánh tay ba',
            attentionGranted: 20,
            knowledgeIdUnlocked: 'k_memory_loss',
            fatherReaction: 'Ba giật mình rồi cười xoà, mắt hoen lệ: "Đúng rồi... mạ con tên Lan. Dạo này cái đầu ba hay quên quá con ơi..."'
          },
          {
            label: 'Thắp một nén hương trầm cùng ba nguyện cầu bình an',
            attentionGranted: 15,
            knowledgeIdUnlocked: 'k_incense_prayer',
            fatherReaction: 'Khói hương trầm vấn vương. Ba thì thầm: "Cầu mong cho con gái ba đời đời được an yên..."'
          },
          {
            label: 'Thúc giục ba kể tiếp',
            attentionGranted: 0,
            fatherReaction: 'Ba ngập ngừng thở dài rồi im lặng ngắm chùm tăm hương xòe hoa.'
          }
        ]
      }
    ]
  }
};

export const KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  {
    id: 'k_hand_tremor',
    title: 'Bàn tay run đột ngột',
    category: 'health_sign',
    description: 'Ở làng Sình, tay phải ba thoáng run trượt mộc bản. Đây là dấu hiệu rối loạn thần kinh/mạch máu não sớm.'
  },
  {
    id: 'k_father_fatigue',
    title: 'Sự cố gắng lặng thầm của Ba',
    category: 'father_memory',
    description: 'Ba luôn cố mỉm cười xoa dịu con dù cơ thể đang mệt mỏi suy kiệt.'
  },
  {
    id: 'k_chest_tightness',
    title: 'Cơn tức ngực & lo âu tết dâng cúng',
    category: 'health_sign',
    description: 'Ở làng hoa giấy Thanh Tiên, ba bị tức ngực nhẹ và lo lắng không kịp làm hoa dâng cúng tổ tiên.'
  },
  {
    id: 'k_tea_moment',
    title: 'Ngụm chè xanh bên Dòng Hương',
    category: 'father_memory',
    description: 'Ba thích uống chè xanh Huế nóng ấm để dịu bớt cơn tức ngực và ngắm sông.'
  },
  {
    id: 'k_dizziness_sign',
    title: 'Cơn choáng váng tối sầm mắt',
    category: 'health_sign',
    description: 'Bên gánh kẹo cau, ba bị hạ huyết áp/thiếu máu não thoáng qua làm suýt ngã.'
  },
  {
    id: 'k_sweet_memory',
    title: 'Ký ức vị kẹo cau tuổi thơ',
    category: 'father_memory',
    description: 'Kẹo cau là món quà mạ hay mua dỗ con gái ngày thơ bé.'
  },
  {
    id: 'k_memory_loss',
    title: 'Trạng thái quên từ & mất trí nhớ ngắn hạn',
    category: 'health_sign',
    description: 'Tại làng hương Thủy Xuân, ba ngập ngừng quên cả tên mạ do triệu chứng thiếu máu não tiền đột quỵ.'
  },
  {
    id: 'k_incense_prayer',
    title: 'Lời nguyện cầu của Ba',
    category: 'father_memory',
    description: 'Điều ba mong muốn nhất không phải cho mình, mà là sự bình an của con gái.'
  }
];

export const SCENES: Record<string, Scene> = {
  prologue: {
    id: 'prologue',
    type: 'narrative',
    title: 'Ngày Đã Mất',
    location: 'Bến thuyền Sông Hương, Huế - 8:00 AM',
    storyText: 'Nắng sớm chiếu lên dòng sông Hương êm đềm. Hôm nay là ngày nghỉ, ba rủ bạn đi dọc các làng nghề truyền thống Huế. Trong ký ức lần đầu, bạn đã cắm mặt vào điện thoại, trả lời qua loa những câu chuyện của ba...',
    fatherDialogue: 'Con gái ơi, xem kìa! Sông Hương mùa này trong vắt. Hôm nay ba đưa con đi thăm lại các làng nghề Huế nhé!',
    choices: [
      {
        text: 'Bắt đầu bước vào chuyến đi làng nghề cùng Ba',
        nextSceneId: 'scene_lang_sinh'
      }
    ]
  },
  scene_lang_sinh: {
    id: 'scene_lang_sinh',
    type: 'craft',
    title: 'Làng Tranh Sình - Mộc Bản Cổ',
    location: 'Làng Sình, Phú Vang - 9:30 AM',
    storyText: 'Mùi mực tàu và gỗ thị thơm nồng không gian gian nhà cổ làng Sình. Ba hồ hởi cầm chiếc khuôn gỗ khắc hình tranh dân gian đưa cho bạn...',
    fatherDialogue: 'In dập mộc bản này cần sự tập trung và đôi tay êm ái con ạ. Hãy xoè bàn tay ✋ ấn phẳng mộc bản xuống nhé.',
    craftId: 'lang_sinh',
    choices: [
      {
        text: 'Hoàn thành mộc bản & đi tiếp tới Làng Hoa Giấy',
        nextSceneId: 'scene_thanh_tien'
      }
    ]
  },
  scene_thanh_tien: {
    id: 'scene_thanh_tien',
    type: 'craft',
    title: 'Làng Hoa Giấy Thanh Tiên',
    location: 'Làng Thanh Tiên - 11:30 AM',
    storyText: 'Những chùm hoa giấy ngũ sắc rực rỡ giăng khắp hiên nhà. Ba đón lấy cành tre uốn cánh hoa sen dâng cúng tổ tiên...',
    fatherDialogue: 'Con chắp hai ngón tay ✌️ vê cánh hoa giúp ba nào. Hoa giấy Thanh Tiên giữ được vẻ đẹp sắc màu qua muôn mùa mưa nắng.',
    craftId: 'thanh_tien',
    choices: [
      {
        text: 'Hoàn thành cành hoa giấy & ghé gánh Kẹo Cau',
        nextSceneId: 'scene_keo_cau'
      }
    ]
  },
  scene_keo_cau: {
    id: 'scene_keo_cau',
    type: 'craft',
    title: 'Gánh Kẹo Cau Bên Bến Sông',
    location: 'Bến đò Chợ Dinh - 2:30 PM',
    storyText: 'Tiếng rao kẹo cau lanh lảnh bên bờ sông. Ba dừng chân bên cụ bà bán kẹo, đôi mắt ánh lên niềm hoài niệm ngọt ngào...',
    fatherDialogue: 'Ngón tay con giơ ra ☝️ di chuyển xẻ miếng kẹo cau vàng óng cho ba ngấm vị ngọt quê hương nhé con.',
    craftId: 'keo_cau',
    choices: [
      {
        text: 'Thưởng thức kẹo cau & đến Làng Hương Thủy Xuân',
        nextSceneId: 'scene_thuy_xuan'
      }
    ]
  },
  scene_thuy_xuan: {
    id: 'scene_thuy_xuan',
    type: 'craft',
    title: 'Làng Hương Thủy Xuân',
    location: 'Đồi Vọng Cảnh, Thủy Xuân - 4:30 PM',
    storyText: 'Sắc đỏ, vàng, xanh của những chùm tăm hương xòe rực rỡ dưới ánh nắng chiều Huế. Mùi thơm ngát của bột trầm lan tỏa trong không khí...',
    fatherDialogue: 'Nắm chặt bàn tay ✊ se lớp bột trầm lên chân tăm hương con nhé. Mùi trầm này sẽ mang lời cầu nguyện của mình đi xa...',
    craftId: 'thuy_xuan',
    choices: [
      {
        text: 'Nghỉ chân tại Phu Văn Lâu lúc hoàng hôn',
        nextSceneId: 'scene_phu_van_lau'
      }
    ]
  },
  scene_phu_van_lau: {
    id: 'scene_phu_van_lau',
    type: 'narrative',
    title: 'Hoàng Hôn Phu Văn Lâu',
    location: 'Phu Văn Lâu - Sông Hương - 6:00 PM',
    storyText: 'Mặt trời lặn dần đằng sau Phu Văn Lâu, nhuộm đỏ rực cả dòng sông Hương. Hai cha con ngồi bên ghế đá nhìn dòng nước lững lờ trôi.',
    fatherDialogue: 'Hôm nay ba hạnh phúc lắm... Cảm ơn con vì đã dành trọn một ngày dịu dàng ở bên ba.',
    choices: [
      {
        text: 'Khép lại một ngày & Đánh giá kết cục',
        action: 'check_ending'
      }
    ]
  }
};

export const ENDINGS: Record<string, Ending> = {
  ending_infinite_loop: {
    id: 'ending_infinite_loop',
    title: 'KẾT CỤC 1: NGÀY LẶP MÃI',
    subtitle: 'Mắc kẹt trong sự vô tình',
    emotionTone: 'Trầm buồn & Hoài niệm',
    description: 'Bạn đã đi qua ngày ấy một cách vội vã, hoàn thành các nghề thủ công như một nhiệm vụ vô hồn mà không hề nhận ra những cái thở dốc, bàn tay run hay cơn choáng váng của ba. Khi hoàng hôn buông xuống, ba ngã gục... Và bạn lại tỉnh dậy ở buổi sáng hôm đó trong nỗi bất lực.',
    quote: '"Có những điều chỉ khi mất đi ta mới biết mình đã lơ đễnh đến nhường nào..."',
    bgStyle: 'from-slate-950 via-stone-900 to-zinc-950 border-amber-800/40'
  },
  ending_delayed: {
    id: 'ending_delayed',
    title: 'KẾT CỤC 2: TRỄ MỘT NHỊP',
    subtitle: 'Nỗi niềm do dự',
    emotionTone: 'Xót xa & Rời rạc',
    description: 'Bạn đã thoáng thấy bàn tay run của ba ở làng Sình, thấy ba choáng váng ở gánh kẹo cau, nhưng vì e ngại hoặc do dự mà bạn đã không dừng lại hỏi han kịp lúc. Ba được đưa vào viện cấp cứu kịp thời nhưng phải gánh chịu di chứng...',
    quote: '"Sự quan tâm không nằm ở suy nghĩ, mà ở hành động ngay khoảnh khắc ấy."',
    bgStyle: 'from-amber-950 via-stone-900 to-amber-900 border-amber-600/50'
  },
  ending_in_time: {
    id: 'ending_in_time',
    title: 'KẾT CỤC 3: KỊP NHÌN THẤY BA',
    subtitle: 'Sự hiện diện cứu rỗi',
    emotionTone: 'Ấm áp & Hy vọng',
    description: 'Nhờ chú ý đến từng chi tiết nhỏ — đỡ lấy bàn tay run ở mộc bản, đưa ly nước chè ấm ở làng hoa giấy, dìu ba ngồi ghế mây bên gánh kẹo — bạn đã phát hiện sớm cơn thiếu máu não cục bộ. Bạn chủ động đưa ba nghỉ ngơi và đến bác sĩ thăm khám trước khi biến cố xảy ra.',
    quote: '"Cứu một người không phải bằng phép thuật y khoa, mà bằng tình yêu thương và sự hiện diện trọn vẹn."',
    bgStyle: 'from-emerald-950 via-stone-900 to-teal-900 border-emerald-500/50'
  },
  ending_peaceful_release: {
    id: 'ending_peaceful_release',
    title: 'KẾT CỤC 4: BUÔNG (BÌNH AN)',
    subtitle: 'Chấp nhận & Chữa lành',
    emotionTone: 'Thanh thản & Dịu êm',
    description: 'Bạn hoàn thành bông hoa giấy Thanh Tiên cùng ba, lắng nghe những dòng tâm sự về mạ và gia đình. Bạn hiểu rằng sinh sinh tử tử là quy luật, nhưng quan trọng nhất là hai cha con đã trao nhau trọn vẹn tình yêu thương không một chút tiếc nuối.',
    quote: '"Không còn sợ hãi chia ly, vì tình yêu đã lấp đầy mọi khoảng trống của thời gian."',
    bgStyle: 'from-rose-950 via-purple-950 to-pink-950 border-pink-500/50'
  },
  ending_wholeness: {
    id: 'ending_wholeness',
    title: 'KẾT CỤC (ẨN): TRỌN VẸN KÝ ỨC',
    subtitle: 'Sự hòa giải vĩnh hằng',
    emotionTone: 'Rực rỡ & Tinh khôi',
    description: 'Bạn làm chủ tất cả 4 nghề thủ công Huế, thu thập trọn vẹn mọi mảnh ghép ký ức và trao cho ba sự quan tâm yêu thương sâu sắc nhất. Vòng lặp thời gian khép lại trong ánh sáng hoàng hôn sông Hương thanh bình.',
    quote: '"Một ngày thật sự sống bên nhau có giá trị hơn cả ngàn năm lặp lại trong nuối tiếc."',
    bgStyle: 'from-amber-900 via-orange-950 to-yellow-950 border-amber-400/60'
  }
};
