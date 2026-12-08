"""מנוע 6 הסגנונות של רוני: קובץ סצנות (JSON) נכנס, MP4 אנכי 1080x1920 יוצא.

python render.py scenes.json out.mp4                      סרטון בלי סאונד
  --bpm 120                     כל סצנה מתעגלת לכפולה של ביט, כדי שהחיתוך ייפול על הביט
  --music music.mp3             מוזיקת רקע (מומלץ מספרייה חינמית: Pixabay, Mixkit, Freesound)
  --sfx whoosh.wav              אפקט קול שנכנס בדיוק על כל חיתוך (רק אחרי שהתמונה נעולה)
  --sheet sheet.png             דף פריימים לבדיקה עצמית (ציון 1–10 בשישה מדדים)
  --preview 1,2.5               שמירת פריימים בודדים בלבד, בלי סרטון
"""
import json, subprocess, pathlib, argparse, tempfile
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent


def load(path, bpm):
    scenes = json.loads(pathlib.Path(path).read_text(encoding='utf-8'))
    base = pathlib.Path(path).resolve().parent
    for s in scenes:
        img = s.get('params', {}).get('image')
        if img and not img.startswith(('http', 'data:', 'file:')):
            s['params']['image'] = (base / img).as_uri()
        if bpm:  # חיתוך על הביט
            beat = 60 / bpm
            s['duration'] = max(2, round(s['duration'] / beat)) * beat
    return scenes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('scenes'); ap.add_argument('out')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--bpm', type=float)
    ap.add_argument('--music'); ap.add_argument('--sfx'); ap.add_argument('--sheet')
    ap.add_argument('--preview')
    a = ap.parse_args()
    scenes = load(a.scenes, a.bpm)
    with sync_playwright() as p:
        exe = '/opt/pw-browsers/chromium'
        kw = {'executable_path': exe} if pathlib.Path(exe).exists() else {}
        b = p.chromium.launch(args=['--allow-file-access-from-files'], **kw)
        pg = b.new_page(viewport={'width': 1080, 'height': 1920})
        pg.goto((HERE / 'index.html').as_uri())
        pg.evaluate("document.fonts.load('900 40px R','אבג 123').then(()=>document.fonts.load('700 40px R','אבג 123'))")
        pg.wait_for_function("document.fonts.status==='loaded'")
        total = pg.evaluate("s=>setScenes(s)", scenes)
        pg.wait_for_timeout(300)
        canvas = pg.locator('#c')

        def shot(t, path):
            pg.evaluate(f"draw({t})"); canvas.screenshot(path=path)

        if a.preview:
            for t in [float(x) for x in a.preview.split(',')]:
                shot(t, f"{a.out}_{t:05.2f}.png")
            b.close(); return
        if a.sheet:  # 3 פריימים לכל סצנה: התחלה, אמצע, שיא
            from PIL import Image
            tmp = pathlib.Path(tempfile.mkdtemp()); ims = []; acc = 0
            for s in scenes:
                for f in (0.12, 0.5, 0.92):
                    q = tmp / f'{len(ims)}.png'; shot(acc + s['duration'] * f, str(q))
                    ims.append(Image.open(q).resize((270, 480)))
                acc += s['duration']
            sh = Image.new('RGB', (270 * 3, 480 * len(scenes)), 'white')
            for i, im in enumerate(ims):
                sh.paste(im, ((2 - i % 3) * 270, (i // 3) * 480))  # מימין לשמאל
            sh.save(a.sheet)
        silent = a.out if not (a.music or a.sfx) else a.out + '.silent.mp4'
        n = int(round(total * a.fps))
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(a.fps),
                               '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
                               '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], stdin=subprocess.PIPE)
        for i in range(n):
            pg.evaluate(f"draw({i / a.fps})")
            ff.stdin.write(canvas.screenshot(type='jpeg', quality=92))
        ff.stdin.close(); ff.wait(); b.close()

    if a.music or a.sfx:  # הסאונד נכנס אחרון, על תמונה נעולה
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', silent]; filt = []; mix = []; idx = 1
        if a.music:
            cmd += ['-i', a.music]
            filt.append(f'[{idx}:a]atrim=0:{total},afade=t=in:d=0.4,afade=t=out:st={max(0, total - 1)}:d=1,volume=0.6[m]'); mix.append('[m]'); idx += 1
        if a.sfx:
            cuts = []; acc = 0
            for s in scenes[:-1]:
                acc += s['duration']; cuts.append(acc)
            for j, c in enumerate([0] + cuts):
                cmd += ['-i', a.sfx]
                filt.append(f'[{idx}:a]adelay={int(c * 1000)}|{int(c * 1000)},volume=0.8[s{j}]'); mix.append(f'[s{j}]'); idx += 1
        filt.append(''.join(mix) + f'amix=inputs={len(mix)}:normalize=0,atrim=0:{total}[a]')
        cmd += ['-filter_complex', ';'.join(filt), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-shortest', a.out]
        subprocess.run(cmd, check=True); pathlib.Path(silent).unlink()
    print(f'נוצר {a.out}: {total:.1f} שניות')


if __name__ == '__main__':
    main()
