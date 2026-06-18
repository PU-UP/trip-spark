import type { DestinationPlayGuide } from "@/lib/xhs/types";

/**
 * 玩法攻略种子数据，与 destinations-content.ts 同模式维护。
 * 来源摘录见 content/xhs-sources/{目的地}.md
 */
export const DESTINATION_GUIDE_CONTENT: DestinationPlayGuide[] = [
  {
    destinationName: "淀山湖",
    version: 1,
    updatedAt: "2026-06-19T00:00:00.000Z",
    tldr:
      "上海最大淡水湖，适合周末环湖骑行、露营野餐与看日落。亲子、情侣、朋友结伴都合适，可与朱家角联游。",
    highlights: [
      "环湖绿道骑行（精华段 15–25km）",
      "西岸/东岸露营野餐（周末建议早到）",
      "帆船、皮划艇等水上体验（季节性）",
      "日落观景点拍照",
      "搭配朱家角古镇半日联游",
    ],
    itineraries: {
      halfDay: [
        {
          period: "上午",
          title: "环湖骑行",
          detail: "从常用入口进入绿道，沿湖骑行 15–20km，中途可在观景台休息拍照。",
        },
        {
          period: "下午",
          title: "湖岸野餐 / 露营",
          detail: "选择西岸或东岸草坪野餐；注意现场是否允许明火，垃圾随身带走。",
        },
      ],
      fullDay: [
        {
          period: "上午",
          title: "骑行 + 水上体验",
          detail: "上午骑行后，可在开放时段体验皮划艇或帆船（以现场为准）。",
        },
        {
          period: "下午",
          title: "露营休憩",
          detail: "湖边露营或野餐，带齐垫、遮阳与防蚊用品。",
        },
        {
          period: "傍晚",
          title: "日落打卡",
          detail: "环湖选一处向西的开阔点看日落，节假日建议提前占位。",
        },
      ],
    },
    practicalTips: {
      parking: "环湖各入口有停车场，节假日建议 10 点前到达。",
      budget: "骑行/野餐人均约 ¥50–150；周边餐饮略高。",
      bestSeason: "4–10 月最适合露营与骑行；冬季较静，适合散步。",
      rainyAlternative: "雨天改朱家角古镇或室内用餐，环湖步道湿滑不建议骑行。",
    },
    foodAndSpots: ["湖鲜餐厅（环湖沿线）", "西岸/东岸日落观景点", "绿道观景台"],
    activityTags: ["露营", "亲子游乐", "自然风光"],
    sources: [
      {
        title: "淀山湖露营攻略（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E6%B7%80%E5%B1%B1%E6%B9%96%E9%9C%B2%E8%90%A5",
        summary: "露营点、装备与避坑",
      },
      {
        title: "淀山湖骑行（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E6%B7%80%E5%B1%B1%E6%B9%96%E9%AA%91%E8%A1%8C",
        summary: "路线与租车参考",
      },
      {
        title: "淀山湖一日游（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E6%B7%80%E5%B1%B1%E6%B9%96%E4%B8%80%E6%97%A5%E6%B8%B8",
        summary: "综合玩法参考",
      },
    ],
  },
  {
    destinationName: "朱家角古镇",
    version: 1,
    updatedAt: "2026-06-19T00:00:00.000Z",
    tldr:
      "青浦经典水乡古镇，桥多水多，适合半日漫步与品尝扎肉、粽子。雨天也友好，可与淀山湖组合成一日行程。",
    highlights: [
      "北大街逛吃与水乡小店",
      "放生桥、课植园打卡",
      "扎肉、粽子、蹄髈等地道小吃",
      "可选游船穿行水巷",
      "与淀山湖联游",
    ],
    itineraries: {
      halfDay: [
        {
          period: "上午",
          title: "北大街漫步",
          detail: "从入口进入北大街，沿河道逛小吃与手作店，建议空腹前往。",
        },
        {
          period: "下午",
          title: "放生桥 + 游船",
          detail: "放生桥拍照后可选短途游船（约 20–30 分钟），感受水巷风情。",
        },
      ],
    },
    practicalTips: {
      parking: "古镇 P1/P2 等官方停车场，周末 9 点前较宽松。",
      budget: "小吃+门票人均约 ¥80–150。",
      bestSeason: "春秋最佳；夏季注意防暑，冬季人少更静。",
      rainyAlternative: "以室内茶馆、小吃为主，水乡雨景别有风味。",
    },
    foodAndSpots: ["北大街小吃摊", "放生桥", "课植园"],
    activityTags: ["古镇漫步", "美食", "人文历史"],
    sources: [
      {
        title: "朱家角一日游攻略（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E6%9C%B1%E5%AE%B6%E8%A7%92%E4%B8%80%E6%97%A5%E6%B8%B8",
      },
      {
        title: "朱家角周末自驾（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E6%9C%B1%E5%AE%B6%E8%A7%92%E8%87%AA%E9%A9%BE",
        summary: "停车与路线",
      },
    ],
  },
  {
    destinationName: "周庄古镇",
    version: 1,
    updatedAt: "2026-06-19T00:00:00.000Z",
    tldr:
      "中国第一水乡，双桥、沈厅、万三蹄闻名。适合情侣与朋友结伴，傍晚至夜间水乡灯光体验更佳。",
    highlights: [
      "双桥经典机位拍照",
      "沈厅、张厅等古宅参观",
      "万三蹄、万三糕、阿婆茶",
      "水巷游船",
      "夜景与水乡灯光",
    ],
    itineraries: {
      halfDay: [
        {
          period: "上午",
          title: "双桥 + 沈厅",
          detail: "上午光线适合双桥拍照，随后参观沈厅了解水乡大户人家历史。",
        },
        {
          period: "下午",
          title: "游船 + 美食",
          detail: "水巷游船后安排万三蹄等本地菜，避开 12 点高峰排队。",
        },
      ],
      fullDay: [
        {
          period: "上午",
          title: "古镇核心景点",
          detail: "双桥 → 沈厅 → 张厅 → 全福讲寺，按顺序步行即可。",
        },
        {
          period: "下午",
          title: "水巷漫游",
          detail: "自由逛小店、品阿婆茶，可二次游船从不同码头出发。",
        },
        {
          period: "傍晚",
          title: "水乡夜景",
          detail: "傍晚起灯光亮起，桥与水巷更适合慢逛与摄影。",
        },
      ],
    },
    practicalTips: {
      parking: "周庄古镇停车场，周末易堵，建议错峰或工作日前往。",
      budget: "门票+餐饮人均约 ¥150–250。",
      bestSeason: "3–5 月、9–11 月气候舒适；夏季注意防暑。",
      rainyAlternative: "水乡雨景有韵味，备防滑鞋；部分户外演出可能取消。",
    },
    foodAndSpots: ["万三蹄老店", "双桥", "沈厅"],
    activityTags: ["古镇漫步", "美食", "人文历史"],
    sources: [
      {
        title: "周庄一日游（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E5%91%A8%E5%BA%84%E4%B8%80%E6%97%A5%E6%B8%B8",
      },
      {
        title: "周庄美食 / 万三蹄（搜索）",
        url: "https://www.xiaohongshu.com/search_result?keyword=%E5%91%A8%E5%BA%84%E7%BE%8E%E9%A3%9F",
        summary: "万三蹄、小吃推荐",
      },
    ],
  },
];
