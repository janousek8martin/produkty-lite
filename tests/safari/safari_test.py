"""Zkouška v Safari (macOS a simulátor iPhonu). Spouští .github/workflows/safari.yml.
Bez závislostí: mluví se safaridriverem přímo přes protokol WebDriver."""
import base64, json, os, subprocess, sys, time, traceback, urllib.request, urllib.error

APP = os.environ.get("APP_URL", "https://janousek8martin.github.io/produkty-lite/")
TESTY = "http://localhost:8000/tests/index.html"
DRIVER = "http://localhost:4444"
VYSTUP = "vysledky"
os.makedirs(VYSTUP, exist_ok=True)
zprava = []


def log(*a):
    text = " ".join(str(x) for x in a)
    print(text, flush=True)
    zprava.append(text)


def volej(metoda, cesta, data=None, timeout=240):
    req = urllib.request.Request(DRIVER + cesta, method=metoda,
                                 data=None if data is None else json.dumps(data).encode(),
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.load(r)["value"]
    except urllib.error.HTTPError as e:
        raise RuntimeError(e.read().decode()[:600])


class Safari:
    def __init__(self, caps):
        v = volej("POST", "/session", {"capabilities": {"alwaysMatch": caps}})
        self.s = "/session/" + v["sessionId"]
        self.info = v["capabilities"]
        volej("POST", self.s + "/timeouts", {"script": 60000, "pageLoad": 120000})

    def jdi(self, url):
        volej("POST", self.s + "/url", {"url": url})

    def js(self, kod):
        return volej("POST", self.s + "/execute/sync", {"script": kod, "args": []})

    def js_async(self, kod):
        """kod je tělo async funkce; vrácená hodnota je výsledek."""
        skript = ("const hotovo=arguments[arguments.length-1];(async()=>{" + kod +
                  "})().then(hotovo,e=>hotovo({chyba:String(e)}))")
        return volej("POST", self.s + "/execute/async", {"script": skript, "args": []})

    def cekej(self, vyraz, sekund=60):
        konec = time.time() + sekund
        while time.time() < konec:
            if self.js("return !!(" + vyraz + ")"):
                return True
            time.sleep(1)
        return False

    def snimek(self, jmeno):
        with open(f"{VYSTUP}/{jmeno}.png", "wb") as f:
            f.write(base64.b64decode(volej("GET", self.s + "/screenshot")))

    def konec(self):
        volej("DELETE", self.s)


def zkousky(b, kde):
    """Vrátí seznam nesplněných bodů."""
    chyby = []

    def over(nazev, ok, detail=""):
        log(f"[{kde}] {'OK ' if ok else 'NE '} {nazev} {detail}")
        if not ok:
            chyby.append(nazev)

    log(f"[{kde}] prohlížeč: {b.info.get('browserName')} {b.info.get('browserVersion')}, {b.info.get('platformName')}")

    b.jdi(TESTY)
    hotovo = b.cekej("document.querySelector('#v h2')", 120)
    souhrn = b.js("const h=document.querySelector('#v h2');return h?h.textContent:document.getElementById('v').textContent")
    spatne = b.js("return [...document.querySelectorAll('#v div.ko')].map(d=>d.textContent.slice(0,300))")
    over("testy výpočtů", hotovo and not spatne, souhrn)
    for s in spatne:
        log("      ", s)

    b.jdi(APP)
    over("načtení seznamu karet", b.cekej("document.querySelectorAll('article').length>0"),
         str(b.js("return document.querySelectorAll('article').length")) + " karet")
    b.snimek(kde + "-1-seznam")
    over("stránka se nerozjíždí do šířky",
         b.js("return document.documentElement.scrollWidth<=window.innerWidth+1"),
         str(b.js("return document.documentElement.scrollWidth+' / '+window.innerWidth")))

    sw = b.js_async("""
      if(!('serviceWorker' in navigator)) return {chyba:'bez service workeru'};
      const reg=await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),45000))]);
      if(!reg) return {chyba:'service worker se neaktivoval'};
      const k=await caches.keys(); let n=0;
      for(const x of k) n+=(await (await caches.open(x)).keys()).length;
      return {pamet:k, souboru:n};""")
    over("service worker a uložené soubory", not sw.get("chyba") and sw.get("souboru", 0) > 15, json.dumps(sw))

    b.jdi(APP)
    b.cekej("document.querySelectorAll('article').length>0")
    ze_sw = b.js("return !!navigator.serviceWorker.controller")
    over("po obnovení řídí stránku service worker", ze_sw)

    b.js("localStorage.setItem('zkouska','1')")
    over("ukládání v prohlížeči", b.js("return localStorage.getItem('zkouska')==='1'"))
    b.js("localStorage.removeItem('zkouska')")

    b.js("document.querySelector('article').click()")
    over("otevření karty", b.cekej("location.hash.startsWith('#karta-') && document.querySelector('.v3dwrap svg')"))
    time.sleep(2)
    b.snimek(kde + "-2-karta")
    over("karta se nerozjíždí do šířky",
         b.js("return document.documentElement.scrollWidth<=window.innerWidth+1"),
         str(b.js("return document.documentElement.scrollWidth+' / '+window.innerWidth")))
    b.js("const v=document.querySelector('.views'); v&&v.scrollIntoView()")
    time.sleep(1)
    b.snimek(kde + "-3-vykresy")

    b.js("location.hash=location.hash+'-plan'")
    over("výrobní plán přípravku", b.cekej("document.getElementById('pSeq') || document.querySelector('.diag svg')"))
    time.sleep(2)
    b.snimek(kde + "-4-plan")

    b.js("location.hash='#cenik'")
    time.sleep(2)
    b.snimek(kde + "-5-cenik")
    return chyby


def simulator():
    """Vybere a spustí nejnovější dostupný iPhone v simulátoru."""
    d = json.loads(subprocess.check_output(["xcrun", "simctl", "list", "devices", "available", "-j"]))
    for runtime in sorted(d["devices"], reverse=True):
        if "iOS" not in runtime:
            continue
        for dev in d["devices"][runtime]:
            if dev["name"].startswith("iPhone"):
                log(f"[iphone] simulátor: {dev['name']} ({runtime.split('.')[-1]})")
                subprocess.run(["xcrun", "simctl", "boot", dev["udid"]], check=False)
                subprocess.run(["xcrun", "simctl", "bootstatus", dev["udid"], "-b"], check=True, timeout=600)
                return dev
    raise RuntimeError("žádný simulátor iPhonu")


def jen_snimky(dev):
    """Náhradní cesta bez ovládání: otevřít adresu v Safari simulátoru a vyfotit."""
    for jmeno, url in (("testy", TESTY), ("seznam", APP)):
        subprocess.run(["xcrun", "simctl", "openurl", dev["udid"], url], check=True, timeout=180)
        time.sleep(60)
        subprocess.run(["xcrun", "simctl", "io", dev["udid"], "screenshot",
                        f"{VYSTUP}/iphone-snimek-{jmeno}.png"], check=True, timeout=120)
        log(f"[iphone] snímek: {jmeno}")


def main():
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8000"],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    driver = subprocess.Popen(["safaridriver", "-p", "4444"])
    time.sleep(3)
    selhani = []
    try:
        try:
            b = Safari({"browserName": "safari"})
            volej("POST", b.s + "/window/rect", {"x": 0, "y": 0, "width": 1280, "height": 900})
            selhani += zkousky(b, "macos")
            b.konec()
        except Exception as e:
            log("[macos] CHYBA:", e)
            traceback.print_exc()
            selhani.append("macos")

        try:
            dev = simulator()
            try:
                b = Safari({"browserName": "safari", "platformName": "ios", "safari:useSimulator": True,
                            "safari:deviceUDID": dev["udid"]})
                selhani += zkousky(b, "iphone")
                b.konec()
            except Exception as e:
                log("[iphone] ovládání přes safaridriver nevyšlo:", str(e)[:400])
                jen_snimky(dev)
        except Exception as e:
            log("[iphone] CHYBA:", e)
            traceback.print_exc()
            selhani.append("iphone")
    finally:
        driver.terminate()
        server.terminate()
        log("Nesplněno:", ", ".join(selhani) if selhani else "nic")
        with open(f"{VYSTUP}/zprava.txt", "w", encoding="utf-8") as f:
            f.write("\n".join(zprava) + "\n")
    sys.exit(1 if selhani else 0)


main()
