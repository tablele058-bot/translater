import urllib.request, re, json, os, base64

# Method 1: Scrape the Kaggle kernel page
url = 'https://www.kaggle.com/code/sunnybhai9989/gpu-1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    resp = urllib.request.urlopen(req)
    html = resp.read().decode('utf-8', errors='ignore')
    gradio_urls = re.findall(r'https?://[a-f0-9]+\.gradio\.live', html)
    for u in gradio_urls:
        print('GRADIO_URL:', u)
except Exception as e:
    print('Scrape error:', e)

# Method 2: Try Kaggle API with proper auth
with open(os.path.expanduser('~/.kaggle/kaggle.json')) as f:
    creds = json.load(f)
auth = base64.b64encode(f'{creds["username"]}:{creds["key"]}'.encode()).decode()

for endpoint in [
    'https://www.kaggle.com/api/v1/kernels/sunnybhai9989/gpu-1',
    'https://www.kaggle.com/api/v1/kernels/status/sunnybhai9989/gpu-1',
]:
    req = urllib.request.Request(endpoint, headers={'Authorization': f'Basic {auth}'})
    try:
        resp = urllib.request.urlopen(req)
        data = resp.read().decode()
        print(f'API {endpoint.split("/")[-1]}:', data[:500])
    except urllib.error.HTTPError as e:
        body = e.read().decode()[:200]
        print(f'API error {endpoint.split("/")[-1]}: {e.code} {body}')
