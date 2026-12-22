"""The keyword search the testers used.

Usage: python3 test/search.py current|new "your question"
"""
import csv,math,pathlib,re,sys
from collections import Counter,defaultdict
STOP=set("a an and are at be by did do does for from had has have how i if in is it its last many more much my of on or per that the their them there they this to was were what when which who will with year years ireland irish people number each".split())
def stem(w):
    for s in("ations","ation","ings","ing","ies","ers","es","ed","er","s"):
        if w.endswith(s) and len(w)-len(s)>=3: return w[:-len(s)]
    return w
tok=lambda s:[stem(w) for w in re.findall(r"[a-z0-9]+",s.lower()) if w not in STOP]
class Ix:
    def __init__(s,docs):
        s.d=docs;s.tf=[Counter(tok(x["title"])*2+tok(x["description"])) for x in docs];s.L=[sum(t.values()) for t in s.tf];s.av=sum(s.L)/len(docs)
        df=Counter(w for t in s.tf for w in t);n=len(docs);s.idf={w:math.log(1+(n-c+.5)/(c+.5)) for w,c in df.items()}
    def q(s,q,k=10):
        w=set(tok(q));r=[(sum(s.idf[x]*t[x]*2.2/(t[x]+1.2*(.25+.75*l/s.av)) for x in w if x in t),-i) for i,(t,l) in enumerate(zip(s.tf,s.L))]
        return [s.d[-i] for sc,i in sorted(r,reverse=True)[:k] if sc>0]
if __name__=="__main__":
    if len(sys.argv)<3 or sys.argv[1] not in("current","new"): sys.exit(__doc__)
    rows=csv.DictReader(open(pathlib.Path(__file__).parents[1]/"data/descriptions.csv",encoding="utf-8"))
    ix=Ix([dict(title=r["title"],description=r[sys.argv[1]+"_description"]) for r in rows])
    for q in sys.argv[2:]:
        print("\n## "+q)
        for x in ix.q(q): print("-",x["title"],"|",x["description"][:700])
