// 정적 데이터: 문장 카드, 메뉴 사전, 추천 장소, 체크리스트
window.DATA = {
  phrases: [
    {
      cat: "기본",
      items: [
        { ko: "저는 중국어를 못해요", zh: "我不会说中文", py: "wǒ bú huì shuō Zhōngwén" },
        { ko: "저는 한국인이에요", zh: "我是韩国人", py: "wǒ shì Hánguó rén" },
        { ko: "번역기로 말해 주세요", zh: "请用翻译软件跟我说", py: "qǐng yòng fānyì ruǎnjiàn gēn wǒ shuō" },
        { ko: "화장실 어디예요?", zh: "洗手间在哪里？", py: "xǐshǒujiān zài nǎlǐ?" },
        { ko: "감사합니다", zh: "谢谢", py: "xièxie" },
        { ko: "사진 좀 찍어 주실 수 있어요?", zh: "可以帮我们拍张照吗？", py: "kěyǐ bāng wǒmen pāi zhāng zhào ma?" },
        { ko: "괜찮아요 / 필요 없어요", zh: "不用了，谢谢", py: "bú yòng le, xièxie" }
      ]
    },
    {
      cat: "식당",
      items: [
        { ko: "두 명이에요", zh: "两个人", py: "liǎng ge rén" },
        { ko: "메뉴판 주세요", zh: "请给我菜单", py: "qǐng gěi wǒ càidān" },
        { ko: "영어 메뉴 있어요?", zh: "有英文菜单吗？", py: "yǒu Yīngwén càidān ma?" },
        { ko: "추천 메뉴가 뭐예요?", zh: "有什么推荐的菜？", py: "yǒu shénme tuījiàn de cài?" },
        { ko: "이거 주세요", zh: "我要这个", py: "wǒ yào zhège" },
        { ko: "고수 빼 주세요", zh: "不要香菜", py: "bú yào xiāngcài" },
        { ko: "안 맵게 해 주세요", zh: "不要辣", py: "bú yào là" },
        { ko: "조금만 맵게 해 주세요", zh: "微辣", py: "wēi là" },
        { ko: "물 좀 주세요", zh: "请给我一杯水", py: "qǐng gěi wǒ yì bēi shuǐ" },
        { ko: "포장해 주세요", zh: "打包", py: "dǎbāo" },
        { ko: "계산할게요", zh: "买单", py: "mǎidān" },
        { ko: "따로 계산할게요", zh: "我们分开付", py: "wǒmen fēnkāi fù" }
      ]
    },
    {
      cat: "교통",
      items: [
        { ko: "여기로 가 주세요", zh: "请带我去这里", py: "qǐng dài wǒ qù zhèlǐ" },
        { ko: "여기서 세워 주세요", zh: "请在这里停车", py: "qǐng zài zhèlǐ tíngchē" },
        { ko: "얼마나 걸려요?", zh: "要多长时间？", py: "yào duō cháng shíjiān?" },
        { ko: "지하철역 어디예요?", zh: "地铁站在哪里？", py: "dìtiě zhàn zài nǎlǐ?" },
        { ko: "트렁크 열어 주세요", zh: "请打开后备箱", py: "qǐng dǎkāi hòubèixiāng" },
        { ko: "영수증 주세요", zh: "请给我发票", py: "qǐng gěi wǒ fāpiào" }
      ]
    },
    {
      cat: "쇼핑·결제",
      items: [
        { ko: "얼마예요?", zh: "多少钱？", py: "duōshao qián?" },
        { ko: "알리페이 되나요?", zh: "可以用支付宝吗？", py: "kěyǐ yòng Zhīfùbǎo ma?" },
        { ko: "카드 되나요?", zh: "可以刷卡吗？", py: "kěyǐ shuākǎ ma?" },
        { ko: "좀 깎아 주세요", zh: "便宜一点吧", py: "piányi yìdiǎn ba" },
        { ko: "이거 있어요?", zh: "有这个吗？", py: "yǒu zhège ma?" },
        { ko: "그냥 구경할게요", zh: "我只是看看", py: "wǒ zhǐshì kànkan" }
      ]
    },
    {
      cat: "호텔",
      items: [
        { ko: "체크인할게요", zh: "我要办理入住", py: "wǒ yào bànlǐ rùzhù" },
        { ko: "체크아웃할게요", zh: "我要退房", py: "wǒ yào tuìfáng" },
        { ko: "짐 맡길 수 있어요?", zh: "可以寄存行李吗？", py: "kěyǐ jìcún xíngli ma?" },
        { ko: "와이파이 비밀번호가 뭐예요?", zh: "WiFi密码是多少？", py: "WiFi mìmǎ shì duōshao?" },
        { ko: "택시 좀 불러 주세요", zh: "请帮我叫一辆出租车", py: "qǐng bāng wǒ jiào yí liàng chūzūchē" }
      ]
    },
    {
      cat: "긴급",
      items: [
        { ko: "도와주세요", zh: "请帮帮我", py: "qǐng bāngbang wǒ" },
        { ko: "길을 잃었어요", zh: "我迷路了", py: "wǒ mílù le" },
        { ko: "약국 어디예요?", zh: "药店在哪里？", py: "yàodiàn zài nǎlǐ?" },
        { ko: "병원에 데려가 주세요", zh: "请带我去医院", py: "qǐng dài wǒ qù yīyuàn" },
        { ko: "경찰 좀 불러 주세요", zh: "请帮我叫警察", py: "qǐng bāng wǒ jiào jǐngchá" },
        { ko: "휴대폰을 잃어버렸어요", zh: "我的手机丢了", py: "wǒ de shǒujī diū le" }
      ]
    }
  ],

  dishes: [
    { zh: "小笼包", py: "xiǎolóngbāo", ko: "샤오롱바오", desc: "육즙 가득한 작은 찐만두. 상하이 대표 음식" },
    { zh: "蟹粉小笼", py: "xièfěn xiǎolóng", ko: "게살 샤오롱바오", desc: "게살·게알이 들어간 샤오롱바오" },
    { zh: "生煎包", py: "shēngjiānbāo", ko: "성지엔바오", desc: "바닥을 바삭하게 구운 육즙 만두" },
    { zh: "葱油拌面", py: "cōngyóu bànmiàn", ko: "총유반면", desc: "파기름 간장 비빔면" },
    { zh: "红烧肉", py: "hóngshāoròu", ko: "홍샤오러우", desc: "달짝지근한 간장 삼겹살 조림" },
    { zh: "糖醋小排", py: "tángcù xiǎopái", ko: "탕추샤오파이", desc: "새콤달콤한 돼지갈비" },
    { zh: "排骨年糕", py: "páigǔ niángāo", ko: "파이구녠가오", desc: "돼지갈비 튀김 + 떡" },
    { zh: "油爆虾", py: "yóubào xiā", ko: "유바오샤", desc: "달콤짭짤하게 볶은 새우" },
    { zh: "馄饨", py: "húntun", ko: "훈툰", desc: "완탕(만둣국)" },
    { zh: "葱油饼", py: "cōngyóubǐng", ko: "총유빙", desc: "바삭한 파전병" },
    { zh: "粢饭团", py: "cífàntuán", ko: "츠판퇀", desc: "속을 넣은 찹쌀 주먹밥 (아침)" },
    { zh: "油条", py: "yóutiáo", ko: "유탸오", desc: "길쭉한 꽈배기 튀김 (아침)" },
    { zh: "豆浆", py: "dòujiāng", ko: "더우장", desc: "두유 (甜 단맛 / 咸 짠맛)" },
    { zh: "麻辣烫", py: "málàtàng", ko: "마라탕", desc: "재료 골라 담는 매운 탕" },
    { zh: "火锅", py: "huǒguō", ko: "훠궈", desc: "중국식 샤브샤브" },
    { zh: "炒饭", py: "chǎofàn", ko: "차오판", desc: "볶음밥" },
    { zh: "饺子", py: "jiǎozi", ko: "자오쯔", desc: "물만두/교자" },
    { zh: "奶茶", py: "nǎichá", ko: "나이차", desc: "밀크티" }
  ],

  keywords: [
    { zh: "牛", ko: "소고기" }, { zh: "猪", ko: "돼지고기" }, { zh: "鸡", ko: "닭고기" },
    { zh: "鸭", ko: "오리" }, { zh: "羊", ko: "양고기" }, { zh: "鱼", ko: "생선" },
    { zh: "虾", ko: "새우" }, { zh: "蟹", ko: "게" }, { zh: "蛋", ko: "계란" },
    { zh: "豆腐", ko: "두부" }, { zh: "面", ko: "면" }, { zh: "饭", ko: "밥" },
    { zh: "汤", ko: "국/탕" }, { zh: "包", ko: "찐빵/만두" }, { zh: "饺", ko: "교자" },
    { zh: "辣", ko: "매운" }, { zh: "麻", ko: "얼얼한" }, { zh: "甜", ko: "단" },
    { zh: "酸", ko: "신" }, { zh: "咸", ko: "짠" }, { zh: "炒", ko: "볶음" },
    { zh: "烤", ko: "구이" }, { zh: "炸", ko: "튀김" }, { zh: "蒸", ko: "찜" },
    { zh: "煮", ko: "삶음" }, { zh: "凉", ko: "차가운(냉채)" }, { zh: "冰", ko: "아이스" },
    { zh: "热", ko: "따뜻한" }, { zh: "少冰", ko: "얼음 적게" }, { zh: "去冰", ko: "얼음 빼고" },
    { zh: "少糖", ko: "덜 달게" }, { zh: "大/中/小", ko: "大 큰 / 中 중간 / 小 작은" }
  ],

  // 추천 장소: 기사에게는 중국어 이름만 보여줘도 대부분 통함
  suggestedPlaces: [
    { ko: "와이탄 (더 번드)", zh: "外滩", addr: "上海市黄浦区中山东一路" },
    { ko: "위위안 (예원)", zh: "豫园", addr: "上海市黄浦区" },
    { ko: "난징동루 보행가", zh: "南京路步行街", addr: "上海市黄浦区" },
    { ko: "신톈디", zh: "新天地", addr: "上海市黄浦区" },
    { ko: "톈쯔팡", zh: "田子坊", addr: "上海市黄浦区泰康路" },
    { ko: "우캉루 (우캉맨션)", zh: "武康大楼", addr: "上海市徐汇区" },
    { ko: "동방명주 타워", zh: "东方明珠", addr: "上海市浦东新区" },
    { ko: "상하이 타워", zh: "上海中心大厦", addr: "上海市浦东新区" },
    { ko: "푸동 국제공항", zh: "浦东国际机场", addr: "上海市浦东新区" },
    { ko: "훙차오 국제공항", zh: "虹桥国际机场", addr: "上海市长宁区" }
  ]
};
