import type { StylePresetId } from '../types';
import { EXTRA_SHOWCASE_TEMPLATES } from './showcaseTemplatesMore';

export type ShowcaseCategory = '品牌落地页' | '跨境独立站' | 'ERP 与企业系统' | '工具与全栈';

export type ShowcaseFilter = '全部' | ShowcaseCategory;

export const SHOWCASE_FILTERS: ReadonlyArray<ShowcaseFilter> = [
  '全部',
  '品牌落地页',
  '跨境独立站',
  'ERP 与企业系统',
  '工具与全栈',
];

export interface QuickScenarioPill {
  id: string;
  label: string;
  stylePreset: StylePresetId;
  prompt: string;
}

export const QUICK_SCENARIO_PILLS: ReadonlyArray<QuickScenarioPill> = [
  {
    id: 'luxury',
    label: '高定奢品官网',
    stylePreset: 'luxury',
    prompt:
      '为巴黎小众高定香氛品牌「MAISON NOIR」设计一座杂志级品牌官网。采用高定奢品风格：全屏黑白影调 Hero（大面积留白、衬线大标题、极宽字间距）、克制的半透明导航栏、香调叙事章节（前调/中调/尾调）、可交互的瓶身规格与礼盒定制切换器（50ml / 100ml / 巴黎沙龙典藏礼盒，联动价格与故事文案），以及私人品香沙龙预约表单（通过标准 fetch 保存至云端集合 salon_bookings）。',
  },
  {
    id: 'flagship',
    label: '旗舰硬件发布',
    stylePreset: 'flagship',
    prompt:
      '打造「AURA 15 Ultra」光学影像旗舰手机发布会官网。采用硬件旗舰风格：深邃钛金雕塑光影全屏 Hero、巨型参数叙事带（1" 光学主摄 / 5800mAh / 120W）、交互式配色与存储版本切换器（原色钛 / 釉白陶瓷 / 曜石黑 + 512GB / 1TB 联动报价），以及发售首销预约表单（保存至云端集合 preorders）。',
  },
  {
    id: 'd2c',
    label: '跨境独立站',
    stylePreset: 'clean',
    prompt:
      '构建北欧极简风精品咖啡订阅跨境独立站「NORDIC BREW」，支持选择烘焙度、研磨度与双周/月度周期订阅折扣计算器，含实时购物车汇总与下单结账表单（保存至云端集合 subscriptions）。',
  },
  {
    id: 'erp',
    label: '轻量 ERP 系统',
    stylePreset: 'clean',
    prompt:
      '构建多仓进销存与采购轻量 ERP 系统「OmniERP」，采用高密度清爽表格风格，含库存总货值/低库存预警 KPI、供应商筛选、行内一键快速入库/销售出库及出入库流水记录（保存至云端集合 inventory 与 stock_movements）。',
  },
  {
    id: 'ev',
    label: '智能汽车官网',
    stylePreset: 'ev_future',
    prompt:
      '构建未来智能纯电轿跑「AERO P9」官方旗舰落地页。采用智能出行风格：深邃暗廊全屏 Hero、锐利横向参数带（0.192 Cd 风阻 / 2.8s 零百加速 / 850km CLTC 续航）、交互式配置版本切换器（后驱长续航 / 四驱性能版 / 激光雷达 Max），以及预约试驾表单（城市/门店/时间/手机号，通过标准 fetch 保存至云端集合 test_drives）。',
  },
];

export type ShowcasePreviewId =
  | 'maison_noir'
  | 'aura_15'
  | 'aero_p9'
  | 'apex_8k'
  | 'velo'
  | 'nordic_brew'
  | 'kinetic'
  | 'omni_erp'
  | 'flow_crm'
  | 'ops_desk'
  | 'peiliaojun'
  | 'ledger';

export interface ShowcaseSectionSpec {
  name: string;
  intent: string;
  interaction: string;
}

export interface ShowcaseDesignTokens {
  bg: string;
  surface: string;
  ink: string;
  accent: string;
  fontHeading: string;
  fontBody: string;
}

export interface ShowcaseFileSpec {
  path: string;
  purpose: string;
}

export interface ShowcaseApiSpec {
  collection: string;
  fields: Array<{ name: string; type: string; desc: string }>;
  samplePayload: Record<string, unknown>;
}

export interface ShowcaseAgentTask {
  agent: 'Maya' | 'Leo' | 'Alex' | 'Sam';
  role: string;
  output: string;
}

export interface ShowcaseEngineeringSpec {
  sections: ShowcaseSectionSpec[];
  tokens: ShowcaseDesignTokens;
  fileTree: ShowcaseFileSpec[];
  api: ShowcaseApiSpec;
  agents: ShowcaseAgentTask[];
}

export interface ShowcaseGalleryItem {
  src: string;
  title: string;
  tag: string;
}

export interface ShowcaseTemplate {
  id: ShowcasePreviewId;
  title: string;
  category: ShowcaseCategory;
  domain: string;
  description: string;
  stylePreset: StylePresetId;
  styleLabel: string;
  image?: string;
  gallery: ReadonlyArray<ShowcaseGalleryItem>;
  hasCloudDb?: boolean;
  prompt: string;
  highlights: {
    pages: string[];
    features: string[];
    dataModel: string;
    stackNote: string;
  };
  engineering: ShowcaseEngineeringSpec;
}

export const BASE_SHOWCASE_TEMPLATES: ReadonlyArray<ShowcaseTemplate> = [
  {
    id: 'maison_noir',
    title: 'MAISON NOIR · 高定香氛奢品官网',
    category: '品牌落地页',
    domain: 'maison-noir.quark.notenap.com',
    description: '巴黎静奢黑白影调、衬线宽字距排版，含典藏规格切换与私人沙龙预约。',
    stylePreset: 'luxury',
    styleLabel: '高定奢品',
    image: '/showcase/luxury.jpg',
    gallery: [
      { src: '/showcase/luxury.jpg', title: 'N°09 水晶方瓶雕塑', tag: 'HERO' },
      { src: '/showcase/luxury-2.jpg', title: '光影石材静奢陈列', tag: 'ATELIER' },
      { src: '/showcase/luxury-3.jpg', title: '天然白花与原精萃取', tag: 'NOTES' },
      { src: '/showcase/luxury-4.jpg', title: '巴黎工坊典藏礼盒', tag: 'COFFRET' },
    ],
    hasCloudDb: true,
    prompt:
      '为巴黎小众高定香氛品牌「MAISON NOIR」设计一座杂志级品牌官网，主推香氛「N°09 · PARIS」。采用高定奢品风格（极致黑白对比、Playfair Display 与 Noto Serif SC 衬线标题、超宽字间距、大量呼吸留白与极细分割线）：\n1. 全屏 Hero（min-h-[85vh]）与极简半透明粘性顶栏。\n2. 巨幅杂志式香调章节（冷杉雪松 / 晚香玉 / 琥珀麝香）。\n3. 交互式规格与礼盒切换器（50ml Extrait / 100ml Extrait / 巴黎沙龙典藏礼盒，平滑切换价格、浓度与故事文案）。\n4. 巴黎/上海私人品香沙龙预约表单，通过标准 fetch 调用 window.__QUARK_APP__ REST API 持久化至云端集合 salon_bookings。',
    highlights: {
      pages: ['全屏黑白杂志 Hero', '香调金字塔叙事带', '典藏规格与礼盒切换', '私人沙龙预约表单'],
      features: [
        '高对比衬线排版、超宽 tracking 与克制微交互',
        '50ml / 100ml / 典藏礼盒实时联动浓度、价格与描述',
        '沙龙预约记录直存云端 PostgreSQL 集合 salon_bookings',
      ],
      dataModel: 'salon_bookings { name, email, city, edition, preferredDate }',
      stackNote: 'Playfair Display / Noto Serif SC + Cloud PG REST API',
    },
    engineering: {
      sections: [
        { name: '粘性极简导航栏', intent: '克制呈现品牌徽标与锚点，滚动时叠加微弱磨砂衬底', interaction: '平滑锚点跳转至香调/典藏/沙龙预约区' },
        { name: '全屏黑白影调 Hero', intent: '大面积负空间凸显水晶瓶雕塑感与奢品呼吸节奏', interaction: '主 CTA 直达典藏规格选购与沙龙预约' },
        { name: '三幕香调金字塔', intent: '以杂志分栏呈现前调、中调、尾调的原料溯源', interaction: '悬停微妙凸显香调层次与留香时长' },
        { name: '典藏规格切换器', intent: '让访客在同一视口比较 50ml/100ml 与典藏礼盒', interaction: '点击即时联动价格、香精浓度与瓶身故事文案' },
        { name: '私人品香沙龙预约', intent: '完成品牌线下的私享线索转化闭环', interaction: '提交写入 Cloud PG salon_bookings 并生成回执编号' },
      ],
      tokens: {
        bg: '#FAF9F6',
        surface: '#FFFFFF',
        ink: '#111110',
        accent: '#6F6254',
        fontHeading: 'Playfair Display / Noto Serif SC',
        fontBody: 'Inter / Noto Sans SC',
      },
      fileTree: [
        { path: 'index.html', purpose: '页面入口与衬线字体加载配置' },
        { path: 'src/App.tsx', purpose: '整站节奏编排与粘性导航状态' },
        { path: 'src/components/EditionSwitcher.tsx', purpose: '50ml / 100ml / 典藏礼盒交互切换' },
        { path: 'src/components/SalonBookingForm.tsx', purpose: '私人沙龙预约表单与 Cloud PG 提交' },
        { path: 'src/data/fragrance.ts', purpose: '香调金字塔与规格文案结构化配置' },
      ],
      api: {
        collection: 'salon_bookings',
        fields: [
          { name: 'name', type: 'string', desc: '访客姓名' },
          { name: 'email', type: 'string', desc: '联系邮箱' },
          { name: 'city', type: 'string', desc: '沙龙城市（巴黎 / 上海 / 东京）' },
          { name: 'edition', type: 'string', desc: '意向规格版本' },
          { name: 'preferredDate', type: 'string', desc: '期望品香日期' },
        ],
        samplePayload: {
          name: 'Claire Laurent',
          email: 'claire@maison.example',
          city: '上海 · 静安私邸',
          edition: '100ml Extrait',
          preferredDate: '2027-01-12',
        },
      },
      agents: [
        { agent: 'Maya', role: 'PM / Creative Director', output: '输出静奢品牌叙事结构、4 大核心章节与预约转化指标' },
        { agent: 'Leo', role: 'Architect', output: '定义衬线 Design Tokens、规格状态流与 salon_bookings 集合 Schema' },
        { agent: 'Alex', role: 'Engineer', output: '流式生成完整 React 19 + Tailwind 组件及 Cloud PG fetch 调用' },
        { agent: 'Sam', role: 'QA / Auto-Fixer', output: '校验 esbuild 打包零报错、响应式留白与表单提交边界' },
      ],
    },
  },
  {
    id: 'aura_15',
    title: 'AURA 15 Ultra · 光学影像旗舰手机',
    category: '品牌落地页',
    domain: 'aura15.quark.notenap.com',
    description: '深邃钛金雕塑光影、巨幅光学参数叙事，支持机身配色与容量联动选配。',
    stylePreset: 'flagship',
    styleLabel: '硬件旗舰',
    image: '/showcase/flagship.jpg',
    gallery: [
      { src: '/showcase/flagship.jpg', title: '1" 钛金属光学主摄', tag: 'OPTICS' },
      { src: '/showcase/flagship-2.jpg', title: '精工中框与曲面过渡', tag: 'CRAFT' },
      { src: '/showcase/flagship-3.jpg', title: '暗光雕塑成像质感', tag: 'NIGHT' },
      { src: '/showcase/flagship-4.jpg', title: '旗舰级全焦段镜头组', tag: 'LENS' },
    ],
    hasCloudDb: true,
    prompt:
      '构建「AURA 15 Ultra」光学影像旗舰手机发布会级官网。采用硬件旗舰风格（深邃钛金古铜雕塑光影、克制无衬线超大标题与留白）：\n1. 全屏 Hero 突出「1" 光学主摄 · 钛金属机身」核心视觉主张与粘性简洁导航栏。\n2. 巨型参数叙事带（1" 光学主摄 / 5800mAh 硅碳电池 / 120W 闪充，避免密集仪表盘小卡片）。\n3. 交互式外观配色与存储切换器（原色钛 / 釉白陶瓷 / 曜石黑 + 512GB / 1TB，联动展示材质色板与预估售价）。\n4. 发售首销预约表单，通过标准 fetch 保存至云端集合 preorders。',
    highlights: {
      pages: ['钛金全屏发布 Hero', '巨型光学参数叙事', '机身配色与容量选配', '首销预约登记区'],
      features: [
        '古铜雕塑暗调光影与清晰参数字阶对比',
        '3 配色 × 2 容量矩阵实时联动视觉色板与报价',
        '预约记录持久化到云端集合 preorders',
      ],
      dataModel: 'preorders { name, phone, finish, storage, price }',
      stackNote: 'Industrial Keynote Spec + Cloud PG REST API',
    },
    engineering: {
      sections: [
        { name: '发布会极简顶栏', intent: '锚定产品型号与首销预约入口', interaction: '快速滚动至选配或预约模块' },
        { name: '光学雕塑 Hero', intent: '放大钛金属镜环质感与 1" 主摄叙事张力', interaction: '平滑切换查看参数与即刻选配' },
        { name: '巨型参数叙事带', intent: '用超大字号凸显三大硬核指标，拒绝零碎图表', interaction: '响应式三栏等比缩放' },
        { name: '配色与存储选配器', intent: '模拟旗舰官网真实购买前配置体验', interaction: '原色钛/釉白陶瓷/曜石黑 + 512GB/1TB 联动算价' },
        { name: '首销优先预约表单', intent: '收集真实预订意向并锁定配置组合', interaction: 'POST preorders 返回订单排队回执' },
      ],
      tokens: {
        bg: '#0E0A07',
        surface: '#19130E',
        ink: '#F8F5F0',
        accent: '#D4A574',
        fontHeading: 'Inter / Noto Sans SC',
        fontBody: 'Inter / JetBrains Mono',
      },
      fileTree: [
        { path: 'index.html', purpose: '页面元数据与无阻塞字体声明' },
        { path: 'src/App.tsx', purpose: '发布会多章节滚动布局与配置状态' },
        { path: 'src/components/SpecBand.tsx', purpose: '巨型光学/续航/闪充参数叙事带' },
        { path: 'src/components/ConfigPicker.tsx', purpose: '机身材质与容量组合选配器' },
        { path: 'src/components/PreorderForm.tsx', purpose: '首销预约表单与云端 PG 提交' },
      ],
      api: {
        collection: 'preorders',
        fields: [
          { name: 'name', type: 'string', desc: '预约人姓名' },
          { name: 'phone', type: 'string', desc: '联系手机号' },
          { name: 'finish', type: 'string', desc: '机身配色（原色钛/釉白陶瓷/曜石黑）' },
          { name: 'storage', type: 'string', desc: '存储容量（512GB / 1TB）' },
          { name: 'price', type: 'number', desc: '预估零售价（CNY）' },
        ],
        samplePayload: {
          name: '林远',
          phone: '138****9021',
          finish: '原色钛',
          storage: '1TB',
          price: 7999,
        },
      },
      agents: [
        { agent: 'Maya', role: 'PM', output: '规划工业发布会节奏与配色×容量选配转化漏斗' },
        { agent: 'Leo', role: 'Architect', output: '设计价格计算矩阵与 preorders 云端 JSONB 结构' },
        { agent: 'Alex', role: 'Engineer', output: '实现平滑色板切换、巨型参数排版及预约回执组件' },
        { agent: 'Sam', role: 'QA', output: '验证深色对比度、移动端选配折行与打包健康度' },
      ],
    },
  },
  {
    id: 'aero_p9',
    title: 'AERO P9 · 未来智能纯电轿跑',
    category: '品牌落地页',
    domain: 'aerop9.quark.notenap.com',
    description: '暗廊流体光影、锐利性能参数带，内置版本配置器与全国预约试驾。',
    stylePreset: 'ev_future',
    styleLabel: '智能出行',
    image: '/showcase/ev.jpg',
    gallery: [
      { src: '/showcase/ev.jpg', title: '暗廊流体雕塑轮廓', tag: 'EXTERIOR' },
      { src: '/showcase/ev-2.jpg', title: '0.192 Cd 极低风阻姿态', tag: 'AERO' },
      { src: '/showcase/ev-3.jpg', title: '全景极简智能座舱', tag: 'COCKPIT' },
      { src: '/showcase/ev-4.jpg', title: '夜间贯穿式光语系统', tag: 'LIGHTING' },
    ],
    hasCloudDb: true,
    prompt:
      '打造未来智能纯电轿跑「AERO P9」官方旗舰落地页。采用智能出行风格（深邃混凝土暗廊流体光感、冷冽银灰与克制冰蓝微光）：\n1. 全屏 Hero（min-h-[85vh]）展示「0.192 Cd · 全域智能驾驶」核心主张与「预约试驾」主行动按钮。\n2. 锐利横向性能参数带（0.192 Cd / 2.8s 破百 / 850km CLTC）。\n3. 交互式版本配置器（后驱长续航 / 四驱性能版 / 激光雷达 Max，动态更新续航、零百加速与指导价）。\n4. 预约试驾表单（城市、姓名、手机号），通过标准 fetch 持久化至云端集合 test_drives。',
    highlights: {
      pages: ['暗廊流体全屏 Hero', '横向核心性能带', '三大版本配置器', '全国预约试驾表单'],
      features: [
        '电影级暗调空气动力学叙事与锐利数字排版',
        '切换车型版本即时刷新续航、零百与价格',
        '试驾线索自动写入云端 PostgreSQL 集合 test_drives',
      ],
      dataModel: 'test_drives { name, phone, city, trim, price }',
      stackNote: 'EV Future Design System + Cloud PG REST API',
    },
    engineering: {
      sections: [
        { name: '全屏暗廊轿跑 Hero', intent: '营造低风阻雕塑轮廓与未来座舱期待感', interaction: '主 CTA 定位到试驾预约与版本选配' },
        { name: '空气动力学参数带', intent: '锐利展示 0.192 Cd / 2.8s / 850km 三组核心数值', interaction: '随选配版本联动高亮零百与续航' },
        { name: '交互式版本配置器', intent: '对比后驱长续航 / 四驱性能版 / 激光雷达 Max', interaction: '即时切换配置亮点、加速曲线与售价' },
        { name: '全国预约试驾表单', intent: '高效收集城市与试驾版本意向线索', interaction: 'POST test_drives 返回体验中心确认单' },
      ],
      tokens: {
        bg: '#080C12',
        surface: '#111824',
        ink: '#F1F5F9',
        accent: '#38BDF8',
        fontHeading: 'Inter / Noto Sans SC',
        fontBody: 'Inter / JetBrains Mono',
      },
      fileTree: [
        { path: 'index.html', purpose: '入口 HTML 与等宽数字字体配置' },
        { path: 'src/App.tsx', purpose: '轿跑官网叙事流与全局选配状态' },
        { path: 'src/components/TrimConfigurator.tsx', purpose: '三版本动力/智驾/续航对比切换' },
        { path: 'src/components/TestDriveForm.tsx', purpose: '城市试驾预约表单与回执组件' },
        { path: 'src/data/trims.ts', purpose: '车型版本参数与价格配置表' },
      ],
      api: {
        collection: 'test_drives',
        fields: [
          { name: 'name', type: 'string', desc: '试驾人姓名' },
          { name: 'phone', type: 'string', desc: '手机号' },
          { name: 'city', type: 'string', desc: '体验中心所在城市' },
          { name: 'trim', type: 'string', desc: '意向版本' },
          { name: 'price', type: 'number', desc: '对应车型指导价' },
        ],
        samplePayload: {
          name: '陈默',
          phone: '139****4418',
          city: '深圳 · 南山旗舰中心',
          trim: '激光雷达 Max',
          price: 299900,
        },
      },
      agents: [
        { agent: 'Maya', role: 'PM', output: '拆解车企发布会核心卖点与城市试驾线索流程' },
        { agent: 'Leo', role: 'Architect', output: '定义车型版本参数联动模型与 test_drives Schema' },
        { agent: 'Alex', role: 'Engineer', output: '构建暗廊美学 Hero、配置器及试驾预约表单' },
        { agent: 'Sam', role: 'QA', output: '校验数字等宽对齐、移动端触控区域与编译零警告' },
      ],
    },
  },
  {
    id: 'apex_8k',
    title: 'APEX 8K · 电影级航拍无人机',
    category: '品牌落地页',
    domain: 'apex8k.quark.notenap.com',
    description: '曜石黑银配香槟金精密强调，宽屏视觉叙事、套装切换与飞行体验预约。',
    stylePreset: 'pro_cinema',
    styleLabel: '黑金影像',
    image: '/showcase/drone.jpg',
    gallery: [
      { src: '/showcase/drone.jpg', title: '黎明山巅全画幅航拍', tag: 'AERIAL' },
      { src: '/showcase/drone-2.jpg', title: '碳纤维三轴电影云台', tag: 'GIMBAL' },
      { src: '/showcase/drone-3.jpg', title: '高海拔雪线实景跟拍', tag: 'CINEMA' },
      { src: '/showcase/drone-4.jpg', title: '双控导演监看套装', tag: 'STUDIO' },
    ],
    hasCloudDb: true,
    prompt:
      '设计专业电影级航拍无人机「APEX 8K PRO」产品发布官网。采用黑金影像风格（深曜石画布、冷冽银灰与克制香槟金 #D6B882 精密强调）：\n1. 宽屏全屏 Hero 突出「全画幅航拍 · 三轴电影云台」。\n2. 宽屏规格故事带（8K 120fps / 46min 续航 / 20km 图传）。\n3. 交互式套装版本切换器（标准单机 / 畅飞套装 / 电影大师版，动态更新包装清单与价格）。\n4. 影视团队飞行体验与样机 RSVP 表单，通过标准 fetch 保存至云端集合 flight_demos。',
    highlights: {
      pages: ['曜石宽屏航拍 Hero', '影像规格故事带', '三大套装交互切换', '飞行体验 RSVP 表单'],
      features: [
        '深邃黑金精密光学美学与宽银幕节奏感',
        '包装清单明细与价格随套装实时切换',
        '体验预约数据直存云端集合 flight_demos',
      ],
      dataModel: 'flight_demos { studioName, contact, email, combo, shootDate }',
      stackNote: 'Pro Cinema Black-Gold Spec + Cloud PG REST API',
    },
    engineering: {
      sections: [
        { name: '黎明山巅全屏 Hero', intent: '以广角航空光影凸显专业电影机定位', interaction: '锚点直达套装清单或试飞申请' },
        { name: '专业影像规格带', intent: '聚焦 8K 120fps / 46min / 20km 三大硬参数', interaction: '悬停微妙凸显香槟金标尺线' },
        { name: '三大套装切换器', intent: '透明对比单机、畅飞与电影大师版配件清单', interaction: '实时更新配件列表、重量与总价' },
        { name: '试飞 RSVP 预约', intent: '承接影视工作室样机借测与线下首飞', interaction: 'POST flight_demos 返回预约编号' },
      ],
      tokens: {
        bg: '#070A10',
        surface: '#111622',
        ink: '#F1F5F9',
        accent: '#D6B882',
        fontHeading: 'Inter / Noto Sans SC',
        fontBody: 'Inter / JetBrains Mono',
      },
      fileTree: [
        { path: 'index.html', purpose: '入口与暗色背景首屏防闪配置' },
        { path: 'src/App.tsx', purpose: '黑金视觉叙事结构与导航控制' },
        { path: 'src/components/ComboSwitcher.tsx', purpose: '标准/畅飞/大师套装配件与报价' },
        { path: 'src/components/FlightRsvpForm.tsx', purpose: '试飞体验预约表单与回执' },
        { path: 'src/data/combos.ts', purpose: '套装配件清单与价格常量' },
      ],
      api: {
        collection: 'flight_demos',
        fields: [
          { name: 'studioName', type: 'string', desc: '团队或个人名称' },
          { name: 'contact', type: 'string', desc: '联系人' },
          { name: 'email', type: 'string', desc: '联系邮箱' },
          { name: 'combo', type: 'string', desc: '申请试飞套装' },
          { name: 'shootDate', type: 'string', desc: '期望试飞日期' },
        ],
        samplePayload: {
          studioName: '北纬影像工作室',
          contact: '周行',
          email: 'zhou@studio.example',
          combo: '电影大师版',
          shootDate: '2027-02-04',
        },
      },
      agents: [
        { agent: 'Maya', role: 'PM', output: '确立专业影视人群关注点与套装清单层级' },
        { agent: 'Leo', role: 'Architect', output: '设计黑金 Token 与 flight_demos 数据集合' },
        { agent: 'Alex', role: 'Engineer', output: '生成宽屏航拍 Hero、套装清单切换与 RSVP 表单' },
        { agent: 'Sam', role: 'QA', output: '验证暗底可读性、套装切换状态同步与打包结果' },
      ],
    },
  },
  {
    id: 'peiliaojun',
    title: '配料君 · AI 食品配料分析官网',
    category: '工具与全栈',
    domain: 'peiliaojun.quark.notenap.com',
    description: '清新克制的消费品牌官网，含可切换食品评分演示与透明算法说明。',
    stylePreset: 'clean',
    styleLabel: '极简清新',
    gallery: [
      { src: '/showcase/food-1.jpg', title: '纯净乳品成分对照', tag: 'DAIRY' },
      { src: '/showcase/food-2.jpg', title: '谷物与低糖零食评测', tag: 'SNACKS' },
      { src: '/showcase/food-3.jpg', title: '饮品含糖量直观对比', tag: 'BEVERAGE' },
      { src: '/showcase/food-4.jpg', title: '天然原食材营养档案', tag: 'FRESH' },
    ],
    prompt:
      '设计「配料君」AI 食品配料分析应用品牌官网。采用极简清新风格（明亮留白、祖母绿健康强调色）：首屏杂志级留白排版配以健康评分环；下方提供交互式食品报告切换演示（纯牛奶 97分 / 碳酸饮料 83分 / 膨化薯片 71分，动态更新评分环、5 级风险配料标签与营养提醒）；底部展示透明评分公式说明卡片与微信扫码体验引导。',
    highlights: {
      pages: ['清新品牌首屏 Hero', '交互式食品评分演示', '透明评分公式卡片', '扫码体验引导区'],
      features: [
        '3 款典型食品实时切换，SVG 评分环平滑过渡',
        '5 级配料风险标签清晰标注糖/钠/添加剂等级',
        '干净通透的消费品牌视觉与高可读中文排版',
      ],
      dataModel: '纯前端演示数据（可扩展 subscribers 收集内测订阅）',
      stackNote: 'Clean Consumer Brand System + SVG 评分环',
    },
    engineering: {
      sections: [
        { name: '清新消费品牌 Hero', intent: '一句话讲清「拍照识别配料表」的核心价值', interaction: '锚点直达在线报告体验与扫码卡片' },
        { name: '交互式食品报告演示', intent: '通过纯牛奶/碳酸饮料/薯片建立可信感', interaction: '点击切换即时重算评分环、风险标签与警示' },
        { name: '透明评分公式卡片', intent: '公开营养与添加剂权重，增强专业信赖', interaction: '分项权重可视化展示' },
        { name: '微信扫码体验 CTA', intent: '承接移动端小程序引流转化', interaction: '一键复制小程序搜索口令' },
      ],
      tokens: {
        bg: '#F7FEFA',
        surface: '#FFFFFF',
        ink: '#0F172A',
        accent: '#059669',
        fontHeading: 'Noto Serif SC / Playfair Display',
        fontBody: 'Inter / Noto Sans SC',
      },
      fileTree: [
        { path: 'index.html', purpose: '页面入口与中文衬线字体' },
        { path: 'src/App.tsx', purpose: '品牌官网结构与当前示例食品状态' },
        { path: 'src/components/ScoreRing.tsx', purpose: '动态 SVG 圆形健康评分环' },
        { path: 'src/components/FoodReportDemo.tsx', purpose: '多食品切换、5 级风险标签与营养提示' },
        { path: 'src/data/foods.ts', purpose: '食品配料与营养评测结构化样本' },
      ],
      api: {
        collection: 'subscribers',
        fields: [
          { name: 'channel', type: 'string', desc: '订阅渠道（wechat / email）' },
          { name: 'contact', type: 'string', desc: '用户邮箱或微信号' },
          { name: 'interest', type: 'string', desc: '关注品类（母婴/控糖/健身）' },
        ],
        samplePayload: {
          channel: 'email',
          contact: 'user@healthy.example',
          interest: '控糖低钠评测',
        },
      },
      agents: [
        { agent: 'Maya', role: 'PM', output: '设计「3 款典型食品对照」降低用户理解成本' },
        { agent: 'Leo', role: 'Architect', output: '规划评分环组件与 5 级配料风险枚举结构' },
        { agent: 'Alex', role: 'Engineer', output: '编写平滑 SVG 动效评分环与交互演示模块' },
        { agent: 'Sam', role: 'QA', output: '核查对比度、风险标签语义色与移动端适配' },
      ],
    },
  },
  {
    id: 'ledger',
    title: 'Ledger · 云端收支记账全栈应用',
    category: '工具与全栈',
    domain: 'ledger.quark.notenap.com',
    description: '极简财务美学与云端 PostgreSQL 实时持久化，支持模拟记一笔即时汇总。',
    stylePreset: 'clean',
    styleLabel: '极简清新',
    gallery: [
      { src: '/showcase/ledger-1.jpg', title: '极简月度收支概览', tag: 'OVERVIEW' },
      { src: '/showcase/ledger-2.jpg', title: '移动端随时记一笔', tag: 'MOBILE' },
      { src: '/showcase/ledger-3.jpg', title: '多维度账目趋势复盘', tag: 'TRENDS' },
      { src: '/showcase/ledger-4.jpg', title: '桌面专注财务规划', tag: 'PLANNING' },
    ],
    hasCloudDb: true,
    prompt:
      '构建「Ledger」个人云端收支记账全栈应用，采用极简清新财务美学（大量留白、清晰等宽数字、克制蓝绿强调色）。支持新增与删除收入/支出记录、按分类与类型筛选、本月结余/收入/支出汇总与 6 个月收支趋势图。请通过标准 fetch 调用 window.__QUARK_APP__ REST API 将数据持久化至云端 PostgreSQL 集合 transactions。',
    highlights: {
      pages: ['收支总览 KPI 卡片', '6 个月走势柱状图', '类型与分类筛选栏', '实时记一笔录入表单'],
      features: [
        '直连云端 PostgreSQL 16 的 transactions 集合',
        '模拟录入后即时重算本月结余、总收入与总支出',
        '一键发布至专属子域名即可跨设备随身记账',
      ],
      dataModel: 'transactions { title, amount, type: income|expense, category, date }',
      stackNote: 'Cloud PostgreSQL JSONB REST API + 等宽数字排版',
    },
    engineering: {
      sections: [
        { name: '财务总览 KPI 条', intent: '一屏清晰读取本月结余、收入与支出', interaction: '随筛选和录入实时重算' },
        { name: '6 个月趋势柱状图', intent: '直观呈现收支剪刀差变化', interaction: '悬停查看单月收入/支出对照' },
        { name: '快速记一笔表单', intent: '极低操作门槛完成收入/支出记录', interaction: '提交即时追加并同步 Cloud PG' },
        { name: '交易明细与筛选', intent: '支持按全部/收入/支出过滤账目', interaction: '一键筛选并支持删除单条流水' },
      ],
      tokens: {
        bg: '#F8FAFC',
        surface: '#FFFFFF',
        ink: '#0F172A',
        accent: '#2563EB',
        fontHeading: 'Inter / Noto Sans SC',
        fontBody: 'JetBrains Mono (tabular-nums)',
      },
      fileTree: [
        { path: 'index.html', purpose: '页面入口与等宽数字字体配置' },
        { path: 'src/App.tsx', purpose: '账本状态管理与 Cloud PG 初始化同步' },
        { path: 'src/components/QuickEntryForm.tsx', purpose: '新增收入/支出极简表单' },
        { path: 'src/components/TrendChart.tsx', purpose: '6 个月收支对比柱状图' },
        { path: 'src/components/TransactionList.tsx', purpose: '筛选栏与流水明细列表' },
      ],
      api: {
        collection: 'transactions',
        fields: [
          { name: 'title', type: 'string', desc: '账目摘要' },
          { name: 'amount', type: 'number', desc: '金额（CNY）' },
          { name: 'type', type: 'string', desc: 'income | expense' },
          { name: 'category', type: 'string', desc: '分类（餐饮/薪资/订阅/出行）' },
          { name: 'date', type: 'string', desc: '记录日期' },
        ],
        samplePayload: {
          title: '精品手冲咖啡',
          amount: 38,
          type: 'expense',
          category: '餐饮',
          date: '2026-12-21',
        },
      },
      agents: [
        { agent: 'Maya', role: 'PM', output: '提炼最小闭环记账路径：总览 → 录入 → 筛选' },
        { agent: 'Leo', role: 'Architect', output: '设计 transactions JSONB Schema 与无状态聚合公式' },
        { agent: 'Alex', role: 'Engineer', output: '实现实时汇总 KPI、趋势图、筛选与 REST CRUD' },
        { agent: 'Sam', role: 'QA', output: '验证金额精度、空金额拦截与刷新持久化一致性' },
      ],
    },
  },
];

export const SHOWCASE_TEMPLATES: ReadonlyArray<ShowcaseTemplate> = [
  ...BASE_SHOWCASE_TEMPLATES.slice(0, 4),
  ...EXTRA_SHOWCASE_TEMPLATES,
  ...BASE_SHOWCASE_TEMPLATES.slice(4),
];
