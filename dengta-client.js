'use strict';

const crypto = require('node:crypto');
const H5_PAGE = 'https://dengtapro.taopiaopiao.com/webcasts.html?pageRadiusColor=4884ff';
const BASE = 'https://acs.m.taopiaopiao.com/h5/';
const APP_KEY = '12574478';
const CONFIG_API = 'mtop.alipictures.gravitywave.media.config.get';
const RANK_API = 'mtop.alipictures.gravitywave.media.rank.list';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

class DengtaClient {
  constructor() {
    this.jar = new Map();
    this.lastRequestAt = 0;
  }

  _cookieHeader() {
    return [...this.jar].map(([key, value]) => key + '=' + value).join('; ');
  }

  _absorb(response) {
    const lines = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const line of lines) {
      const pair = line.split(';')[0];
      const at = pair.indexOf('=');
      if (at > 0) this.jar.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
    }
  }

  async mtop(api, data, version = '3.0') {
    const dataText = JSON.stringify(data);
    let lastError = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const token = (this.jar.get('_m_h5_tk') || '').split('_')[0];
      const t = String(Date.now());
      const sign = crypto.createHash('md5').update(token + '&' + t + '&' + APP_KEY + '&' + dataText).digest('hex');
      const url = new URL(BASE + api + '/' + version + '/');
      for (const [key, value] of Object.entries({ jsv: '2.7.5', appKey: APP_KEY, t, sign, api, v: version, type: 'originaljson', dataType: 'json', data: dataText })) url.searchParams.set(key, value);
      const wait = 300 - (Date.now() - this.lastRequestAt);
      if (wait > 0) await sleep(wait);
      let response;
      try {
        response = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { referer: H5_PAGE, 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', cookie: this._cookieHeader() } });
      } catch (error) {
        lastError = error;
        await sleep(800 * (attempt + 1));
        continue;
      } finally {
        this.lastRequestAt = Date.now();
      }
      this.lastRequestAt = Date.now();
      const text = await response.text();
      this._absorb(response);
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error('灯塔 HTTP ' + response.status);
        await sleep(800 * (attempt + 1));
        continue;
      }
      if (!response.ok) throw new Error('灯塔 HTTP ' + response.status + ': ' + text.slice(0, 300));
      let payload;
      try { payload = JSON.parse(text); } catch { throw new Error('灯塔返回非 JSON: ' + text.slice(0, 300)); }
      const ret = Array.isArray(payload.ret) ? payload.ret.join(' | ') : String(payload.ret || '');
      if (/TOKEN_(EMPTY|EXOIRED|EXPIRED)/i.test(ret) && attempt < 3) continue;
      if (!Array.isArray(payload.ret) || !payload.ret.some(item => String(item).startsWith('SUCCESS::'))) {
        throw new Error('灯塔接口返回失败: ' + ret + ' / ' + (payload.data && payload.data.message || ''));
      }
      return payload;
    }
    const cause = lastError && lastError.cause ? ' [' + (lastError.cause.code || lastError.cause.message || String(lastError.cause)) + ']' : '';
    throw new Error('灯塔签名会话失败: ' + (lastError ? lastError.message + cause : 'token 重试次数已用完'));
  }

  async config(configCode) {
    const payload = await this.mtop(CONFIG_API, { configCode: String(configCode) }, '3.0');
    const envelope = payload.data || {};
    if (String(envelope.code) !== '200' || !envelope.data) throw new Error('灯塔 config 返回结构异常');
    return envelope.data;
  }

  async rankList({ configCode, typeCode, platformCode }, showDate) {
    const request = { configCode: String(configCode), typeCode: String(typeCode), platformCode: String(platformCode), showDate: String(showDate), dateType: '0', isLoop: false };
    const payload = await this.mtop(RANK_API, request, '3.0');
    const envelope = payload.data || {};
    if (String(envelope.code) !== '200' || !envelope.data) throw new Error('灯塔 rank.list 返回 code=' + envelope.code + ' ' + (envelope.message || ''));
    const root = envelope.data;
    const calendar = root.calendarMap || {};
    if (String(calendar.showDate) !== String(showDate)) throw new Error('灯塔返回日期 ' + calendar.showDate + '，请求的是 ' + showDate);
    const rankMap = root.rankMap || {};
    if (!Array.isArray(rankMap.rankList) || !rankMap.rankList.length) throw new Error('灯塔 ' + showDate + ' 榜单为空或结构已变');
    return { request, calendarMap: calendar, titleInfo: rankMap.titleInfo || {}, tips: rankMap.tips || '', tabList: rankMap.tabList || [], market: rankMap.market || null, rows: rankMap.rankList };
  }
}

module.exports = { DengtaClient, H5_PAGE, APP_KEY, CONFIG_API, RANK_API };
