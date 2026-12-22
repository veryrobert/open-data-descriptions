"""Write a description for CSO tables from the details the CSO publishes.

Usage: python3 scripts/describe.py HEBA51 MTD05
"""
import html,json,re,sys,urllib.request
FREQ={"A":"annual","H":"half-yearly","Q":"quarterly","M":"monthly","W":"weekly","D":"daily"}
clean=lambda s:re.sub(r"\s+"," ",html.unescape(str(s))).strip()
def note(ns):
    s=" ".join(ns or []); s=re.sub(r"\[url=[^\]]*\](.*?)\[/url\]",r"\1",s,flags=re.S); s=re.sub(r"\[/?\w+[^\]]*\]","",s); s=clean(s)
    keep=[x for x in re.split(r"(?<=[.!?])\s+",s) if x and not re.search(r"(?i)for (more|further) info|background notes|@|hosted by the CSO|comments or queries|click here|see (the )?(release|statistical)|on our website",x)]
    out=""
    for x in keep:
        if len(out)+len(x)>300: break
        out+=(" " if out else "")+x
    return out
def join(l): return l[0] if len(l)==1 else ", ".join(l[:-1])+" and "+l[-1]
def cats(d):
    c=d["category"]; lab=c.get("label",{}); idx=c.get("index",list(lab)); idx=list(idx) if not isinstance(idx,dict) else sorted(idx,key=idx.get)
    return [clean(lab.get(i,i)) for i in idx]
def build(m):
    D=m["dimension"]; role=m.get("role",{}); tm=role.get("time",[]); me=role.get("metric",["STATISTIC"])
    ex=m.get("extension",{}); parts=[]; facts={}
    title=clean(m["label"]); stats=cats(D[me[0]]) if me and me[0] in D else [title]
    units=[]
    for v in (D[me[0]]["category"].get("unit",{}) if me and me[0] in D else {}).values():
        u=clean(v.get("label",""))
        if u and u not in units: units.append(u)
    br=[];only=None
    stats=list(dict.fromkeys(stats))
    for k in m["id"]:
        if k in tm or k in me: continue
        c=cats(D[k]); l=re.sub(r" of respondent$","",clean(D[k]["label"]))
        if len(c)==1:
            if c[0].lower() in("ireland","state"): only=c[0]
            else: br.append(f"{l} ({c[0]} only)")
        elif len(c)<=6: br.append(f"{l} ({'; '.join(c)})")
        else: br.append(f"{l} ({len(c)} categories, including {'; '.join(c[:4])})")
        facts.setdefault("dims",{})[l]=c
    p=clean((ex.get("product")or{}).get("value","")); t=""
    if tm:
        y=cats(D[tm[0]]); f=FREQ.get((re.search(r"TLIST\((\w)",tm[0])or[0,""])[1],"")
        t=(y[0] if len(y)==1 else f"{y[0]} to {y[-1]}"); facts["time"]=y
        f="quarterly" if re.match(r"\d{4}Q\d",y[0]) else f
        yr=[int(v[:4]) for v in y if re.match(r"\d{4}",v)]
        gap=f=="annual" and len(yr)>1 and max(yr)-min(yr)+1>len(set(yr))
        if gap: t=(", ".join(y) if len(y)<=12 else f"{t}, {len(y)} selected years"); t=f"Years covered: {t}."
        else: t=f"Period: {t}"+(f" ({f})" if f and len(y)>1 else "")+"."
    if [s.lower() for s in stats]==[title.lower()]: parts.append(title.rstrip(".")+".")
    else: parts.append(title.rstrip(".")+". Measures: "+"; ".join(stats[:8])+(f"; and {len(stats)-8} more" if len(stats)>8 else "")+".")
    if br: parts.append("Broken down by "+join(br)+".")
    if only: parts.append("Covers Ireland as a whole only.")
    if t: parts.append(t)
    if units: parts.append(("Unit: " if len(units)==1 else "Units: ")+", ".join(units[:6]).rstrip(".")+".")
    if p: parts.append(f"Source: {p}, {clean((ex.get('copyright')or{}).get('name','Central Statistics Office, Ireland'))}.")
    n=note(m.get("note"))
    if n: parts.append("CSO note: "+n.rstrip(".")+".")
    if m.get("updated"): parts.append("Last updated: "+m["updated"][:10]+".")
    facts.update(stats=stats,units=units,product=p,updated=m.get("updated","")[:10],title=title)
    return " ".join(parts),facts
URL="https://ws.cso.ie/public/api.restful/PxStat.Data.Cube_API.ReadMetadata/{}/JSON-stat/2.0/en"
if __name__=="__main__":
    if len(sys.argv)<2: sys.exit(__doc__)
    for code in sys.argv[1:]:
        try: table=json.load(urllib.request.urlopen(URL.format(code),timeout=30))
        except Exception as e: print(f"{code}: could not read ({e})",file=sys.stderr);continue
        print(f"{code}: {build(table)[0]}\n")
