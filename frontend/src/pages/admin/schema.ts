/**
 * The settings form, as data. Adding a setting is one line here; the page
 * itself only knows how to draw each kind of field.
 */
export type Settings = Record<string, any>
type When = (s: Settings) => unknown

export interface Field {
  key: string
  label: string
  type: 'text' | 'password' | 'number' | 'switch' | 'select' | 'area' | 'grid9'
  hint?: string
  warn?: string                          // shown when `warnIf` holds
  warnIf?: When
  options?: [value: string | number, label: string, literal?: boolean][]
  min?: number; max?: number; step?: number
  placeholder?: string
  wide?: boolean
  show?: When
}
export interface Group { id: string; label: string; hint?: string; fields: Field[] }

type Extra = Partial<Omit<Field, 'key' | 'label' | 'type'>>
const make = (type: Field['type']) => (key: string, label: string, extra: Extra = {}): Field => ({ key, label, type, ...extra })
const text = make('text'), num = make('number'), sw = make('switch'), sel = make('select'), area = make('area')

const VISIBILITY: Field['options'] = [['public', 'vis.public'], ['private', 'vis.private'], ['protected', 'vis.protected']]
const on = (key: string): When => s => s[key]
const both = (a: string, b: string): When => s => s[a] && s[b]

export const GROUPS: Group[] = [
  {
    id: 'site', label: 'set.site', fields: [
      text('title', 'set.siteTitle'),
      text('domain', 'set.domain', { placeholder: 'https://v.example.com', hint: 'set.domainHint' }),
      text('description', 'set.description', { wide: true }),
      text('keywords', 'set.keywords', { wide: true }),
      text('tips', 'set.tips', { wide: true, hint: 'set.noticeHtml' }),
      sw('notice_status', 'set.noticeOn'),
      area('notice', 'set.notice', { hint: 'set.noticeHtml', show: on('notice_status') }),
      area('terms', 'set.terms', { hint: 'set.termsHint' }),
    ],
  },
  {
    id: 'register', label: 'set.register', hint: 'set.registerNote', fields: [
      sw('allow_register', 'set.allowRegister'),
      sw('register_captcha', 'set.registerCaptcha', { show: on('allow_register'), warn: 'set.registerNoCaptcha', warnIf: s => !s.register_captcha }),
      num('register_daily_limit', 'set.registerLimit', { min: 0, show: on('allow_register') }),
      num('register_rate_limit', 'set.registerRate', { min: 1, show: on('allow_register') }),
      sel('default_visibility', 'set.defaultVisibility', { options: VISIBILITY, hint: 'set.defaultVisibilityHint' }),
    ],
  },
  {
    id: 'upload', label: 'set.upload', fields: [
      sw('must_login', 'set.mustLogin'),
      sw('allow_guest', 'set.allowGuest', { hint: 'set.allowGuestHint', show: s => !s.must_login }),
      sw('allow_images', 'set.allowImages'),
      sw('allow_other', 'set.allowOther', { warn: 'set.allowOtherWarn', warnIf: on('allow_other') }),
      num('max_size_mb', 'set.maxSize', { min: 1 }),
      num('max_upload_files', 'set.maxFiles', { min: 1, max: 100 }),
      num('daily_limit_ip', 'set.perIpDay', { min: 0 }),
      num('daily_limit_user', 'set.perUserDay', { min: 0 }),
      text('extensions', 'set.extensions', { wide: true, hint: 'set.extensionsHint' }),
      text('image_extensions', 'set.imageExtensions', { wide: true, show: on('allow_images') }),
    ],
  },
  {
    id: 'transcode', label: 'set.transcode', fields: [
      sw('process_enabled', 'set.processEnabled'),
      sw('compress', 'set.compress', { show: on('process_enabled') }),
      sel('convert_to', 'set.convertTo', { options: [['', 'set.keepFormat'], ['mp4', 'MP4 (H.264)', true], ['webm', 'WebM (VP9)', true]], show: on('process_enabled') }),
      num('crf', 'set.crf', { min: 18, max: 35, show: on('process_enabled') }),
      num('max_width', 'set.maxWidth', { min: 0, show: on('process_enabled') }),
      num('max_height', 'set.maxHeight', { min: 0, show: on('process_enabled') }),
      sw('resize_enabled', 'set.forceSize', { show: on('process_enabled') }),
      num('resize_w', 'set.width', { min: 0, show: both('process_enabled', 'resize_enabled') }),
      num('resize_h', 'set.heightAuto', { min: 0, show: both('process_enabled', 'resize_enabled') }),
      sw('faststart', 'set.faststart', { hint: 'set.faststartHint' }),
      sw('thumbnail', 'set.thumbnail'),
      num('thumbnail_w', 'set.thumbWidth', { min: 16, max: 4096, show: on('thumbnail') }),
      num('min_width', 'set.minWidth', { min: 0 }),
      num('min_height', 'set.minHeight', { min: 0 }),
      sw('image_compress', 'set.imageCompress', { show: both('allow_images', 'process_enabled') }),
      num('image_quality', 'set.imageQuality', { min: 10, max: 100, show: s => s.allow_images && s.process_enabled && s.image_compress }),
    ],
  },
  {
    id: 'watermark', label: 'set.watermark', fields: [
      sel('watermark', 'set.wmMode', { options: [[0, 'set.wmOff'], [1, 'set.wmText'], [2, 'set.wmImage']] }),
      text('water_text', 'set.wmContent', { show: s => s.watermark === 1 }),
      num('water_size', 'set.wmSize', { min: 8, max: 80, show: s => s.watermark === 1 }),
      text('water_color', 'set.wmColor', { placeholder: 'white@0.6', hint: 'set.wmColorHint', show: s => s.watermark === 1 }),
      text('water_img', 'set.wmImg', { placeholder: 'watermark.png', hint: 'set.wmImgHint', show: s => s.watermark === 2 }),
      num('water_opacity', 'set.wmOpacity', { min: 0, max: 1, step: 0.05, show: s => s.watermark === 2 }),
      { key: 'water_position', label: 'set.wmPos', type: 'grid9', show: on('watermark') },
    ],
  },
  {
    id: 'moderation', label: 'set.moderation', fields: [
      sel('check_img', 'set.modMode', { wide: true, options: [[0, 'set.modOff'], [1, 'set.modLocal'], [2, 'set.modApi']], hint: 'set.modHint' }),
      num('check_img_value', 'set.modThreshold', { min: 5, max: 95, show: on('check_img') }),
      sel('check_action', 'set.modAction', { options: [['ban', 'set.modBan'], ['delete', 'set.modDelete']], show: on('check_img') }),
      text('check_api_url', 'set.modApiUrl', {
        placeholder: 'https://', hint: 'set.modApiHint', show: s => s.check_img === 2,
        warn: 'set.modNeedsDomain', warnIf: s => !String(s.domain || '').trim(),
      }),
      { key: 'check_api_key', label: 'set.modApiKey', type: 'password', show: s => s.check_img === 2 },
    ],
  },
  {
    id: 'security', label: 'set.security', fields: [
      sel('check_ip', 'set.ipMode', { options: [[0, 'set.ipOff'], [1, 'set.ipBlack'], [2, 'set.ipWhite']] }),
      num('login_rate_limit', 'set.loginRate', { min: 1 }),
      sw('hash_black', 'set.hashBlack'),
      sw('upload_logs', 'set.uploadLogs'),
      sw('ip_locate', 'set.ipLocate'),
      sw('anti_leech', 'set.antiLeech'),
      text('leech_hosts', 'set.leechHosts', { wide: true, placeholder: 'example.com,blog.example.com', show: on('anti_leech') }),
      sw('leech_allow_empty', 'set.leechAllowEmpty', { hint: 'set.leechHint', show: on('anti_leech') }),
    ],
  },
  {
    id: 'portal', label: 'set.portal', fields: [
      sw('explore_public', 'set.explorePublic'),
      sw('explore_images', 'set.exploreImages', { show: on('explore_public') }),
      sw('stats_public', 'set.statsPublic', { hint: 'set.statsHint' }),
      sw('ad_top', 'set.adTop'),
      area('ad_top_info', 'set.adTopHtml', { show: on('ad_top') }),
      sw('ad_bot', 'set.adBot'),
      area('ad_bot_info', 'set.adBotHtml', { show: on('ad_bot') }),
      sw('player_ad', 'set.adPlayer'),
      area('player_ad_info', 'set.adPlayerHtml', { hint: 'set.adPlayerHint', show: on('player_ad') }),
    ],
  },
  {
    id: 'storage', label: 'set.storage', hint: 'set.diskHint', fields: [
      num('storage_quota_gb', 'set.storageQuota', { min: 0, step: 0.1, wide: true }),
      num('disk_reserve_gb', 'set.diskReserve', { min: 0 }),
      num('disk_warn_gb', 'set.diskWarn', { min: 0 }),
      sw('backup_enabled', 'set.backupEnabled'),
      num('backup_interval_hours', 'set.backupInterval', { min: 1, show: on('backup_enabled') }),
      num('backup_keep', 'set.backupKeep', { min: 1, show: on('backup_enabled') }),
    ],
  },
  {
    id: 'hooks', label: 'set.webhooks', fields: [
      num('webhook_timeout_sec', 'set.hookTimeout', { min: 1, max: 120 }),
      num('webhook_retries', 'set.hookRetries', { min: 1, max: 10 }),
      sw('webhook_allow_private', 'set.hookAllowPrivate', { hint: 'set.hookAllowPrivateHint' }),
    ],
  },
  {
    id: 'code', label: 'set.customCode', fields: [
      area('custom_head', 'set.customHead', { placeholder: '<style>…</style>' }),
      area('footer_code', 'set.footerCode', { placeholder: '<script>…</script>' }),
    ],
  },
]
