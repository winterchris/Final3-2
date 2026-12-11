#!/usr/bin/env python3
"""시험핵심 + 기출통합 과목 페이지 만들기 (공용 엔진 _gichul/v1 사용)

사용법:
  python3 _gichul/tools/build_page.py --meta meta.json --theory theory.html \
      --questions questions.json --out <slug>/index.html

meta.json   : {"id": "simgye-mid", "title": "...", "badge": "...", "h1": "...",
               "intro": ["<p> 안에 들어갈 html", ...]}
theory.html : <section class="sec-card ..."> 들. 단원 section 마다
              <div class="gq-slot" data-chapter="c1"></div> 를 넣으면 그 자리에 그 단원 기출이 들어감.
questions.json : 문항 배열 (스키마는 _gichul/README.md)
"""
import argparse, html, json, re, sys

LEGEND = [
    '<span class="hl-yellow">노란 형광펜</span> = 야마 ♥ 문장 · <span class="hl-red">빨간 박스</span> = 기출 정답 포인트 · '
    '<span class="prof-blue">파란 글씨</span> = 교수님 설명 · <span class="pred">🔮 빨간 배경</span> = 다음 시험 예상(추정)',
    '문제는 보기를 고르면 바로 채점되고, 주관식은 입력 후 Enter. 문제마다 ☆ 별표와 📝 메모를 달 수 있고, '
    '푼 기록·별표·메모는 <b>이 브라우저</b>에 과목별로 저장됩니다 (다른 기기로 옮길 땐 ⚙ 기록 → 내보내기/불러오기).',
]

REQ = ['uid', 'chapter', 'stem', 'exp']


def check(qs):
    seen, errs = set(), []
    for i, q in enumerate(qs):
        for k in REQ:
            if not q.get(k):
                errs.append(f'#{i} {q.get("uid")}: {k} 없음')
        if q.get('uid') in seen:
            errs.append(f'#{i} uid 중복: {q["uid"]}')
        seen.add(q.get('uid'))
        mc = q.get('choices') and q.get('qType') != 'subj'
        if mc:
            n = len(q['choices'])
            for a in (q.get('answer') or []) + sum((q.get('altAnswers') or []), []):
                if not (1 <= a <= n):
                    errs.append(f'{q["uid"]}: 정답 번호 {a} 가 보기 수({n}) 밖')
            if not q.get('answer') and not q.get('validSet'):
                errs.append(f'{q["uid"]}: 객관식인데 answer 없음')
    return errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--meta', required=True)
    ap.add_argument('--theory', required=True)
    ap.add_argument('--questions', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--engine', default='../_gichul/v1')
    a = ap.parse_args()
    meta = json.load(open(a.meta, encoding='utf-8'))
    theory = open(a.theory, encoding='utf-8').read()
    qs = json.load(open(a.questions, encoding='utf-8'))
    errs = check(qs)
    slots = set(re.findall(r'class="gq-slot" data-chapter="([^"]+)"', theory))
    for c in sorted(set(q['chapter'] for q in qs) - slots):
        print(f'알림: 단원 {c} 자리(gq-slot)가 없어 「기타 기출」로 들어갑니다', file=sys.stderr)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        sys.exit(1)
    intro = ''.join(f'<p>• {p}</p>' for p in meta.get('intro', []) + LEGEND)
    data = json.dumps({'id': meta['id'], 'questions': qs}, ensure_ascii=False, separators=(',', ':'))
    data = data.replace('</', '<\\/')
    t = html.escape(meta['title'])
    page = f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title>
<link rel="stylesheet" href="{a.engine}/gichul.css">
</head>
<body>
<header class="hero"><div class="hero-inner">
<a href="../" style="color:#fde68a;font-weight:700;text-decoration:none;font-size:13px">← 기말 암기장 모음</a><br>
<div class="hero-badge">{html.escape(meta.get('badge', ''))}</div>
<h1>{html.escape(meta.get('h1', meta['title']))}</h1>
{intro}
</div></header>
<main class="container">
{theory}
</main>
<script>window.GICHUL={data};</script>
<script src="{a.engine}/gichul.js"></script>
</body>
</html>
'''
    open(a.out, 'w', encoding='utf-8').write(page)
    print(f'{a.out}: {len(qs)}문항, {len(page)//1024}KB')


if __name__ == '__main__':
    main()
