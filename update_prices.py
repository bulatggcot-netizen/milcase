# Обновляет prices.json для MILCASE. Запускается GitHub Actions каждые 30 минут.
import json, urllib.request, datetime, gzip
NAMES = set(json.load(open('names.json', encoding='utf-8')))
def get(url, headers=None):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept-Encoding': 'gzip', **(headers or {})})
    raw = urllib.request.urlopen(req, timeout=60).read()
    try: raw = gzip.decompress(raw)
    except Exception: pass
    return json.loads(raw)
prices, source = {}, ''
try:  # 1) market.csgo.com — цены в рублях
    data = get('https://market.csgo.com/api/v2/prices/RUB.json')
    for it in data['items']:
        n = it['market_hash_name']
        if n in NAMES and float(it['price']) > 0: prices[n] = round(float(it['price']), 2)
    source = 'market.csgo.com'
except Exception as e:
    print('market.csgo.com error:', e)
if len(prices) < 500:  # 2) запасной источник — Skinport
    try:
        for it in get('https://api.skinport.com/v1/items?app_id=730&currency=RUB'):
            n = it['market_hash_name']; v = it.get('suggested_price') or it.get('median_price') or it.get('min_price')
            if n in NAMES and v and n not in prices: prices[n] = round(v, 2)
        source = (source + ' + ' if source else '') + 'Skinport'
    except Exception as e:
        print('skinport error:', e)
if len(prices) < 500:
    raise SystemExit('Слишком мало цен, prices.json не трогаем')
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).strftime('%d.%m.%Y %H:%M МСК')
json.dump({'date': now, 'source': source, 'p': prices}, open('prices.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('ok', len(prices), 'цен,', source, now)
