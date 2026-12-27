"""Browser checks for the 15-slide Group 8 Inventory Management deck.

  ~/.pyenv/versions/3.10.14/bin/python tests/check_inventory.py [group ...]

Groups: model nav labs layout serve engines. Default: all.
"""
import functools
import http.server
import json
import pathlib
import socketserver
import sys
import threading
import urllib.request
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE_DIR = ROOT / "site"
INDEX_FILE = SITE_DIR / "inventory" / "index.html"
FILE_URL = INDEX_FILE.as_uri()
N = 15
NAMES = [
    "Võ Kiều Giang",
    "Cái Hoàng Đăng Hưng",
    "Nguyễn Hoàng Nghĩa",
    "Lê Minh Khoa",
]

VECTORS = json.loads('{"instance":{"k0":400,"h0":0.03,"k":[2500,700,1000,2500,1500],"h":[0.04,0.06,0.04,0.1,0.15],"d":[600,150,40,200,800]},"cases":[{"name":"step0 / all ones","f":[1.0,1.0,1.0,1.0,1.0],"fText":["1","1","1","1","1"],"K":8600.0,"H":174.6,"t0Star":9.925264833546592,"cost":1732.951239937235,"ratios":[2.1148255813953485,1.5790697674418603,12.688953488372093,2.5377906976744184,0.25377906976744186],"orderingPerDay":[40.30119162644732,251.88244766529576,70.52708534628282,100.75297906611831,251.88244766529576,151.12946859917747],"holdingPerDay":[119.1031780025591,44.663691750959664,7.940211866837274,99.25264833546592,595.5158900127956],"warehouseHoldingPerDay":0.0},{"name":"trial 1 (step 1, kept)","f":[0.5,0.5,0.5,0.5,2.0],"fText":["1/2","1/2","1/2","1/2","2"],"K":6750.0,"H":181.2,"t0Star":8.63153006472654,"cost":1564.033247728449,"ratios":[0.6990740740740741,0.5219753086419752,4.194444444444444,0.8388888888888888,1.3422222222222222],"orderingPerDay":[46.34172585862071,144.81789330818972,40.54901012629312,57.927157323275885,144.81789330818972,347.5629439396553],"holdingPerDay":[207.15672155343697,77.68377058253887,13.810448103562464,172.6306012945308,258.9459019417962],"warehouseHoldingPerDay":51.78918038835924},{"name":"trial 2 (step 1, kept)","f":[0.5,0.5,0.3333333333333333,0.5,1.0],"fText":["1/2","1/2","1/3","1/2","1"],"K":5083.333333333333,"H":230.8,"t0Star":6.6369934657634655,"cost":1531.818091898208,"ratios":[1.182377049180328,0.8828415300546449,3.153005464480874,1.4188524590163936,0.5675409836065575],"orderingPerDay":[60.268252795995075,188.3382899874846,52.73472119649569,50.223543996662556,188.3382899874846,226.00594798498153],"holdingPerDay":[159.28784317832316,59.73294119187119,15.928784317832319,132.73986931526932,398.2196079458079],"warehouseHoldingPerDay":0.0},{"name":"trial 3 (step 1, kept)","f":[0.5,0.5,0.25,0.3333333333333333,1.0],"fText":["1/2","1/2","1/4","1/3","1"],"K":4583.333333333333,"H":252.4,"t0Star":6.026442875761162,"cost":1521.0741818421175,"ratios":[1.4340909090909093,1.0707878787878788,2.151136363636364,0.7648484848484849,0.6883636363636365],"orderingPerDay":[66.37414611674694,207.4192066148342,58.077377852153575,41.48384132296684,138.27947107655612,248.90304793780103],"holdingPerDay":[144.63462901826787,54.237985881850456,19.28461720243572,180.79328627283485,361.5865725456697],"warehouseHoldingPerDay":0.0},{"name":"trial 4 (step 1, kept)","f":[0.3333333333333333,0.5,0.2,0.3333333333333333,1.0],"fText":["1/3","1/2","1/5","1/3","1"],"K":4116.666666666666,"H":278.0,"t0Star":5.442086636064925,"cost":1512.900084826049,"ratios":[0.7816014394961761,1.3130904183535763,1.6882591093117407,0.9379217273954115,0.8441295546558705],"orderingPerDay":[73.50121869600238,153.12753895000495,64.3135663590021,36.75060934800119,153.12753895000495,275.62957011000896],"holdingPerDay":[195.9151188983373,48.97877972458433,21.7683465442597,163.26259908194774,326.5251981638955],"warehouseHoldingPerDay":0.0},{"name":"trial 5 (step 1, rejected)","f":[0.3333333333333333,0.3333333333333333,0.16666666666666666,0.3333333333333333,1.0],"fText":["1/3","1/3","1/6","1/3","1"],"K":3966.6666666666665,"H":288.6,"t0Star":5.242997948600351,"cost":1513.1292079660611,"ratios":[0.8420868347338935,0.6287581699346404,1.26313025210084,1.010504201680672,0.909453781512605],"orderingPerDay":[76.29222897307872,158.94214369391398,44.503800234295916,31.788428738782798,158.94214369391398,286.0958586490452],"holdingPerDay":[188.74792614961262,70.78047230610474,25.16639015328169,157.28993845801054,314.5798769160211],"warehouseHoldingPerDay":0.0},{"name":"trial 6 (step 2, kept)","f":[0.3333333333333333,0.5,0.16666666666666666,0.3333333333333333,1.0],"fText":["1/3","1/2","1/6","1/3","1"],"K":4083.333333333333,"H":279.6,"t0Star":5.40447897047426,"cost":1511.0923201446033,"ratios":[0.7925170068027212,1.3314285714285716,1.1887755102040816,0.9510204081632653,0.8559183673469388],"orderingPerDay":[74.01268506830709,154.19309389230645,64.76109943476871,30.83861877846129,154.19309389230645,277.5475690061516],"holdingPerDay":[194.56124293707336,48.64031073426834,25.941499058276452,162.1343691142278,324.2687382284556],"warehouseHoldingPerDay":0.0},{"name":"trial 7 (step 2, rejected)","f":[0.3333333333333333,0.3333333333333333,0.16666666666666666,0.3333333333333333,1.0],"fText":["1/3","1/3","1/6","1/3","1"],"K":3966.6666666666665,"H":288.6,"t0Star":5.242997948600351,"cost":1513.1292079660611,"ratios":[0.8420868347338935,0.6287581699346404,1.26313025210084,1.010504201680672,0.909453781512605],"orderingPerDay":[76.29222897307872,158.94214369391398,44.503800234295916,31.788428738782798,158.94214369391398,286.0958586490452],"holdingPerDay":[188.74792614961262,70.78047230610474,25.16639015328169,157.28993845801054,314.5798769160211],"warehouseHoldingPerDay":0.0},{"name":"trial 8 (step 2, rejected)","f":[0.5,0.5,0.16666666666666666,0.3333333333333333,1.0],"fText":["1/2","1/2","1/6","1/3","1"],"K":4500.0,"H":255.6,"t0Star":5.933908290969266,"cost":1516.7069591717445,"ratios":[1.479166666666667,1.1044444444444448,0.9861111111111112,0.788888888888889,0.7100000000000001],"orderingPerDay":[67.40919818541087,210.653744329409,58.98304841223452,28.087165910587863,140.4358295529393,252.78449319529076],"holdingPerDay":[142.41379898326238,53.40517461872339,28.48275979665248,178.01724872907798,356.03449745815595],"warehouseHoldingPerDay":0.0},{"name":"trial 9 (step 2, kept)","f":[0.3333333333333333,0.5,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/3","1/2","1/7","1/3","1"],"K":4059.523809523809,"H":281.2,"t0Star":5.373346984908591,"cost":1510.9851721562954,"ratios":[0.8017269468882371,1.3469012707722383,0.8835358190196897,0.9620723362658845,0.8658651026392962],"orderingPerDay":[74.44149821767087,155.08645462014763,65.13631094046201,26.58624936345388,155.08645462014763,279.15561831626576],"holdingPerDay":[193.44049145670928,48.36012286417732,30.090743115488113,161.20040954725772,322.40081909451544],"warehouseHoldingPerDay":0.0},{"name":"trial 10 (step 2, rejected)","f":[0.3333333333333333,0.3333333333333333,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/3","1/3","1/7","1/3","1"],"K":3942.8571428571427,"H":290.2,"t0Star":5.212809028339215,"cost":1512.7571800240398,"ratios":[0.851868625872249,0.636061907317946,0.9387939958592131,1.0222423510466987,0.9200181159420288],"orderingPerDay":[76.73405985629188,159.86262470060808,44.76153491617026,27.4050213772471,159.86262470060808,287.75272446109454],"holdingPerDay":[187.66112502021173,70.37292188257939,29.191730558699604,156.38427085017645,312.7685417003529],"warehouseHoldingPerDay":0.0},{"name":"trial 11 (step 2, rejected)","f":[0.5,0.5,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/2","1/2","1/7","1/3","1"],"K":4476.190476190476,"H":257.2,"t0Star":5.899752529400581,"cost":1517.4163505618294,"ratios":[1.4963430851063833,1.1172695035460996,0.7329027355623101,0.7980496453900711,0.718244680851064],"orderingPerDay":[67.79945396127324,211.87329362897887,59.32452221611408,24.21409070045473,141.24886241931924,254.24795235477464],"holdingPerDay":[141.59406070561394,53.097772764605224,33.038614164643256,176.9925758820174,353.9851517640348],"warehouseHoldingPerDay":0.0},{"name":"trial 12 (step 2, rejected)","f":[0.3333333333333333,0.5,0.14285714285714285,0.3333333333333333,2.0],"fText":["1/3","1/2","1/7","1/3","2"],"K":5559.523809523809,"H":233.2,"t0Star":6.905092838931956,"cost":1610.267650038932,"ratios":[0.4854865572210326,0.8156174161313349,0.5350260018354237,0.582583868665239,2.0973019271948607],"orderingPerDay":[57.928258074205694,120.68387098792853,50.68722581492999,20.688663597930606,120.68387098792853,434.4619355565427],"holdingPerDay":[248.5833422015504,62.1458355503876,38.66851989801896,207.15278516795868,207.15278516795868],"warehouseHoldingPerDay":41.43055703359173},{"name":"trial 13 (step 2, rejected)","f":[0.3333333333333333,0.5,0.16666666666666666,0.3333333333333333,1.0],"fText":["1/3","1/2","1/6","1/3","1"],"K":4083.333333333333,"H":279.6,"t0Star":5.40447897047426,"cost":1511.0923201446033,"ratios":[0.7925170068027212,1.3314285714285716,1.1887755102040816,0.9510204081632653,0.8559183673469388],"orderingPerDay":[74.01268506830709,154.19309389230645,64.76109943476871,30.83861877846129,154.19309389230645,277.5475690061516],"holdingPerDay":[194.56124293707336,48.64031073426834,25.941499058276452,162.1343691142278,324.2687382284556],"warehouseHoldingPerDay":0.0},{"name":"trial 14 (step 2, rejected)","f":[0.3333333333333333,0.5,0.14285714285714285,0.5,1.0],"fText":["1/3","1/2","1/7","1/2","1"],"K":4476.190476190476,"H":261.2,"t0Star":5.854404028182123,"cost":1529.1703321611706,"ratios":[0.6753841607565011,1.1346453900709221,0.7443009118541034,1.8235372340425533,0.7294148936170213],"orderingPerDay":[68.32463186252039,142.34298304691745,59.78405287970534,24.401654236614426,213.51447457037622,256.21736948445147],"holdingPerDay":[210.75854501455643,52.68963625363911,32.78466255781989,117.08808056364246,351.2642416909274],"warehouseHoldingPerDay":0.0},{"name":"power-of-two policy","f":[0.5,0.5,0.25,0.5,1.0],"fText":["1/2","1/2","1/4","1/2","1"],"K":5000.0,"H":232.4,"t0Star":6.559669191104821,"cost":1524.4671200127605,"ratios":[1.2104166666666665,0.9037777777777776,1.8156249999999996,1.4525,0.581],"orderingPerDay":[60.978684800510415,190.55839000159503,53.35634920044661,38.11167800031901,190.55839000159503,228.67006800191405],"holdingPerDay":[157.43206058651572,59.037022719943394,20.99094141153543,131.19338382209642,393.5801514662893],"warehouseHoldingPerDay":0.0},{"name":"retuned","f":[0.3333333333333333,0.3333333333333333,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/3","1/3","1/7","1/3","1"],"K":3942.8571428571427,"H":290.2,"t0Star":5.212809028339215,"cost":1512.7571800240398,"ratios":[0.851868625872249,0.636061907317946,0.9387939958592131,1.0222423510466987,0.9200181159420288],"orderingPerDay":[76.73405985629188,159.86262470060808,44.76153491617026,27.4050213772471,159.86262470060808,287.75272446109454],"holdingPerDay":[187.66112502021173,70.37292188257939,29.191730558699604,156.38427085017645,312.7685417003529],"warehouseHoldingPerDay":0.0},{"name":"all 2","f":[2.0,2.0,2.0,2.0,2.0],"fText":["2","2","2","2","2"],"K":16800.0,"H":114.15,"t0Star":17.156617967386335,"cost":1958.4279409771502,"ratios":[2.8311011904761907,2.113888888888889,16.986607142857142,3.397321428571429,0.33973214285714287],"orderingPerDay":[23.314618344966075,291.43272931207594,81.60116420738126,116.57309172483036,291.43272931207594,174.85963758724554],"holdingPerDay":[102.939707804318,38.60239042661925,6.8626471869545345,85.78308983693168,514.69853902159],"warehouseHoldingPerDay":230.32759621216155},{"name":"all 1/2","f":[0.5,0.5,0.5,0.5,0.5],"fText":["1/2","1/2","1/2","1/2","1/2"],"K":4500.0,"H":349.2,"t0Star":5.076730825668095,"cost":1772.7944043232987,"ratios":[2.0208333333333335,1.508888888888889,12.125,2.4250000000000003,0.2425],"orderingPerDay":[78.79086241436883,246.22144504490262,68.94200461257273,98.48857801796105,246.22144504490262,147.73286702694156],"holdingPerDay":[121.84153981603428,45.690577431012855,8.122769321068953,101.5346165133619,609.2076990801714],"warehouseHoldingPerDay":0.0},{"name":"only j5=2","f":[1.0,1.0,1.0,1.0,2.0],"fText":["1","1","1","1","2"],"K":10100.0,"H":126.6,"t0Star":12.63161359159352,"cost":1599.1622806957398,"ratios":[1.3056930693069306,0.974917491749175,7.834158415841583,1.566831683168317,0.6267326732673267],"orderingPerDay":[31.666579815757224,197.91612384848264,55.416514677575144,79.16644953939306,197.91612384848264,237.49934861817917],"holdingPerDay":[151.57936309912225,56.84226116217084,10.105290873274818,126.3161359159352,378.9484077478056],"warehouseHoldingPerDay":75.78968154956112},{"name":"only j5=3","f":[1.0,1.0,1.0,1.0,3.0],"fText":["1","1","1","1","3"],"K":11600.0,"H":110.6,"t0Star":14.483263396958508,"cost":1601.848931703611,"ratios":[0.9931752873563219,0.7415708812260536,5.9590517241379315,1.1918103448275863,1.0726293103448277],"orderingPerDay":[27.618085029372605,172.61303143357878,48.33164880140206,69.04521257343151,172.61303143357878,310.7034565804418],"holdingPerDay":[173.7991607635021,65.17468528631329,11.586610717566806,144.8326339695851,289.6652679391702],"warehouseHoldingPerDay":115.86610717566806},{"name":"only j5=4","f":[1.0,1.0,1.0,1.0,4.0],"fText":["1","1","1","1","4"],"K":13100.0,"H":102.6,"t0Star":15.980007001928266,"cost":1639.54871839784,"ratios":[0.8158396946564885,0.6091603053435115,4.895038167938931,0.9790076335877863,1.5664122137404581],"orderingPerDay":[25.031278143478474,156.44548839674047,43.80473675108733,62.578195358696185,156.44548839674047,375.4691721521771],"holdingPerDay":[191.7600840231392,71.91003150867719,12.784005601542614,159.80007001928266,239.70010502892399],"warehouseHoldingPerDay":143.82006301735439},{"name":"Figure 1.1 pattern on j1,j2","f":[3.0,0.5,1.0,1.0,1.0],"fText":["3","1/2","1","1","1"],"K":13250.0,"H":179.6,"t0Star":12.147020678280523,"cost":2181.604913819182,"ratios":[12.70754716981132,0.2635639412997903,8.471698113207546,1.6943396226415093,0.16943396226415092],"orderingPerDay":[32.92988549161029,617.435352967693,28.813649805159006,82.32471372902573,205.81178432256434,123.48707059353859],"holdingPerDay":[48.58808271312209,109.32318610452471,9.71761654262442,121.47020678280523,728.8212406968314],"warehouseHoldingPerDay":72.88212406968313},{"name":"mixed 1","f":[2.0,3.0,1.0,4.0,1.0],"fText":["2","3","1","4","1"],"K":20000.0,"H":158.1,"t0Star":15.90611289968365,"cost":2514.756449439985,"ratios":[3.2937499999999993,5.533499999999998,4.940625,15.809999999999997,0.0988125],"orderingPerDay":[25.147564494399848,314.3445561799981,132.0247135955992,62.868911235999626,628.6891123599962,94.30336685399944],"holdingPerDay":[95.4366773981019,23.859169349525477,12.72489031974692,39.76528224920913,954.366773981019],"warehouseHoldingPerDay":131.22543142239013},{"name":"mixed 2","f":[0.5,1.0,0.1111111111111111,2.0,3.0],"fText":["1/2","1","1/9","2","3"],"K":11961.111111111111,"H":140.4,"t0Star":13.053206432289958,"cost":1832.6701830935103,"ratios":[0.30567812354853696,0.9129586623316304,0.09057129586623315,5.86901997213191,1.3205294937296796],"orderingPerDay":[30.643811700588188,95.76191156433809,53.626670476029325,8.512169916830052,383.04764625735237,344.7428816316171],"holdingPerDay":[313.276954374959,58.73942894530481,93.98308631248771,65.26603216144979,261.06412864579914],"warehouseHoldingPerDay":124.0054611067546},{"name":"best with j3=1/9","f":[0.3333333333333333,0.5,0.1111111111111111,0.3333333333333333,1.0],"fText":["1/3","1/2","1/9","1/3","1"],"K":4027.777777777778,"H":284.4,"t0Star":5.322099044582885,"cost":1513.6049682793723,"ratios":[0.8172413793103449,1.3729655172413793,0.5448275862068964,0.9806896551724138,0.8826206896551725],"orderingPerDay":[75.15831566628609,156.57982430476267,65.76352620800031,20.877309907301687,156.57982430476267,281.8436837485728],"holdingPerDay":[191.59556560498385,47.89889140124596,38.319113120996775,159.66297133748654,319.3259426749731],"warehouseHoldingPerDay":0.0},{"name":"best with j3=1/8","f":[0.3333333333333333,0.5,0.125,0.3333333333333333,1.0],"fText":["1/3","1/2","1/8","1/3","1"],"K":4041.6666666666665,"H":282.8,"t0Star":5.346327287437945,"cost":1511.941356887451,"ratios":[0.8098510882016039,1.3605498281786945,0.6833118556701033,0.9718213058419246,0.8746391752577323],"orderingPerDay":[74.81771662948212,155.87024297808776,65.46550205079686,23.380536446713165,155.87024297808776,280.566437360558],"holdingPerDay":[192.46778234776602,48.116945586941505,34.21649463960285,160.38981862313835,320.7796372462767],"warehouseHoldingPerDay":0.0},{"name":"best with j5=4","f":[0.3333333333333333,0.5,0.14285714285714285,0.3333333333333333,4.0],"fText":["1/3","1/2","1/7","1/3","4"],"K":8559.52380952381,"H":209.2,"t0Star":9.046049500379993,"cost":1892.4335554794948,"ratios":[0.2828774532529748,0.47523412146499777,0.31174249950327837,0.3394529439035697,4.888122392211405],"orderingPerDay":[44.21819712386024,92.12124400804215,38.69092248337771,15.792213258521516,92.12124400804215,663.2729568579036],"holdingPerDay":[325.65778201367976,81.41444550341994,50.65787720212797,271.38148501139983,135.69074250569992],"warehouseHoldingPerDay":81.41444550341994},{"name":"all 4","f":[4.0,4.0,4.0,4.0,4.0],"fText":["4","4","4","4","4"],"K":33200.0,"H":83.925,"t0Star":28.12796835029226,"cost":2360.639743798278,"ratios":[4.213102409638555,3.145783132530121,25.278614457831328,5.055722891566266,0.5055722891566266],"orderingPerDay":[14.2207213481824,355.51803370455997,99.54504943727679,142.207213481824,355.51803370455997,213.310820222736],"holdingPerDay":[84.38390505087678,31.643964394078793,5.625593670058453,70.31992087573065,421.9195252543839],"warehouseHoldingPerDay":566.4269626540104},{"name":"all 1/9","f":[0.1111111111111111,0.1111111111111111,0.1111111111111111,0.1111111111111111,0.1111111111111111],"fText":["1/9","1/9","1/9","1/9","1/9"],"K":1311.111111111111,"H":1571.4,"t0Star":1.2917883762442515,"cost":2029.9162544302167,"ratios":[1.5413135593220335,1.1508474576271184,9.247881355932199,1.8495762711864403,0.18495762711864402],"orderingPerDay":[309.6482422012195,215.0335015286246,60.20938042801489,86.01340061144984,215.0335015286246,129.02010091717477],"holdingPerDay":[139.51314463437916,52.317429237892185,9.300876308958612,116.26095386198263,697.5657231718958],"warehouseHoldingPerDay":0.0}],"fixedT0Cases":[{"f":[1.0,1.0,1.0,1.0,1.0],"fText":["1","1","1","1","1"],"t0":10,"K":8600.0,"H":174.6,"t0Star":9.925264833546592,"cost":1733.0,"ratios":[2.0833333333333335,1.5555555555555556,12.5,2.5,0.25],"orderingPerDay":[40.0,250.0,70.0,100.0,250.0,150.0],"holdingPerDay":[120.0,45.0,8.0,100.0,600.0],"warehouseHoldingPerDay":0.0},{"f":[0.3333333333333333,0.5,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/3","1/2","1/7","1/3","1"],"t0":5,"K":4059.523809523809,"H":281.2,"t0Star":5.373346984908591,"cost":1514.904761904762,"ratios":[0.9259259259259258,1.5555555555555556,1.0204081632653061,1.111111111111111,1.0],"orderingPerDay":[80.0,166.66666666666666,70.0,28.571428571428573,166.66666666666666,300.0],"holdingPerDay":[180.0,45.0,28.000000000000004,150.0,300.0],"warehouseHoldingPerDay":0.0},{"f":[0.3333333333333333,0.3333333333333333,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/3","1/3","1/7","1/3","1"],"t0":5,"K":3942.8571428571427,"H":290.2,"t0Star":5.212809028339215,"cost":1514.0714285714284,"ratios":[0.9259259259259258,0.691358024691358,1.0204081632653061,1.111111111111111,1.0],"orderingPerDay":[80.0,166.66666666666666,46.666666666666664,28.571428571428573,166.66666666666666,300.0],"holdingPerDay":[180.0,67.5,28.000000000000004,150.0,300.0],"warehouseHoldingPerDay":0.0},{"f":[0.3333333333333333,0.5,0.14285714285714285,0.3333333333333333,1.0],"fText":["1/3","1/2","1/7","1/3","1"],"t0":10,"K":4059.523809523809,"H":281.2,"t0Star":5.373346984908591,"cost":1811.952380952381,"ratios":[0.23148148148148145,0.3888888888888889,0.25510204081632654,0.27777777777777773,0.25],"orderingPerDay":[40.0,83.33333333333333,35.0,14.285714285714286,83.33333333333333,150.0],"holdingPerDay":[360.0,90.0,56.00000000000001,300.0,600.0],"warehouseHoldingPerDay":0.0},{"f":[0.5,0.5,0.5,0.5,2.0],"fText":["1/2","1/2","1/2","1/2","2"],"t0":7,"K":6750.0,"H":181.2,"t0Star":8.63153006472654,"cost":1598.4857142857143,"ratios":[1.0629251700680273,0.7936507936507936,6.377551020408163,1.2755102040816328,2.0408163265306123],"orderingPerDay":[57.142857142857146,178.57142857142858,50.0,71.42857142857143,178.57142857142858,428.57142857142856],"holdingPerDay":[168.0,63.0,11.200000000000001,140.0,210.0],"warehouseHoldingPerDay":42.0},{"f":[0.5,1.0,0.1111111111111111,2.0,3.0],"fText":["1/2","1","1/9","2","3"],"t0":8,"K":11961.111111111111,"H":140.4,"t0Star":13.053206432289958,"cost":2056.738888888889,"ratios":[0.8138020833333334,2.4305555555555554,0.24112654320987648,15.625,3.515625],"orderingPerDay":[50.0,156.25,87.5,13.888888888888888,625.0,562.5],"holdingPerDay":[192.0,36.0,57.60000000000001,40.0,160.0],"warehouseHoldingPerDay":76.0}]}')

bad, total = [], 0


def ok(name, cond, info=""):
    global total
    total += 1
    if not cond:
        bad.append(name)
        print("FAIL", name, info)


def open_page(browser, url=FILE_URL, w=1920, h=1080, **kw):
    ctx = browser.new_context(viewport={"width": w, "height": h}, **kw)
    p = ctx.new_page()
    p.problems = []
    allowed_prefix = url.rsplit("/", 1)[0] + "/"
    p.on("pageerror", lambda e: p.problems.append("pageerror: " + str(e)))
    p.on("console", lambda m: m.type == "error" and p.problems.append("console: " + m.text))
    p.on(
        "request",
        lambda r: None
        if r.url.startswith((allowed_prefix, "data:", "blob:"))
        else p.problems.append("outside request: " + r.url),
    )
    p.on(
        "response",
        lambda r: p.problems.append(f"HTTP {r.status}: {r.url}")
        if r.status >= 400
        else None,
    )
    p.goto(url, wait_until="load")
    p.wait_for_timeout(120)
    return p


def at(p):
    return p.evaluate("window.Deck.nav.current()")


def count_text(p):
    return p.inner_text("#counter").strip()


def model(b):
    p = open_page(b, FILE_URL, 1280, 720, reduced_motion="reduce")
    res = p.evaluate(
        """(tv) => {
          const M = window.Deck.model;
          const inst = tv.instance;
          const errs = [];
          const close = (a, b, lbl) => {
            const rel = b === 0 ? Math.abs(a - b) : Math.abs(a - b) / Math.abs(b);
            if (!(rel <= 1e-9)) errs.push(lbl + ': got ' + a + ' want ' + b);
          };
          for (const c of tv.cases) {
            const r = M.evaluate(inst, c.f);
            close(r.K, c.K, c.name + ' K');
            close(r.H, c.H, c.name + ' H');
            close(r.t0Star, c.t0Star, c.name + ' t0Star');
            close(r.cost, c.cost, c.name + ' cost');
            close(r.warehouseHoldingPerDay, c.warehouseHoldingPerDay, c.name + ' whH');
            c.ratios.forEach((v, i) => close(r.ratios[i], v, c.name + ' ratio ' + i));
            c.orderingPerDay.forEach((v, i) => close(r.orderingPerDay[i], v, c.name + ' ord ' + i));
            c.holdingPerDay.forEach((v, i) => close(r.holdingPerDay[i], v, c.name + ' hold ' + i));
            close(M.evaluate(inst, c.fText).cost, c.cost, c.name + ' fText');
          }
          for (let idx = 0; idx < tv.fixedT0Cases.length; idx++) {
            const c = tv.fixedT0Cases[idx];
            const r = M.evaluate(inst, c.f, c.t0);
            close(r.K, c.K, 'fixed ' + idx + ' K');
            close(r.H, c.H, 'fixed ' + idx + ' H');
            close(r.t0Star, c.t0Star, 'fixed ' + idx + ' t0Star');
            close(r.cost, c.cost, 'fixed ' + idx + ' cost');
            close(r.warehouseHoldingPerDay, c.warehouseHoldingPerDay, 'fixed ' + idx + ' whH');
            c.ratios.forEach((v, i) => close(r.ratios[i], v, 'fixed ' + idx + ' ratio ' + i));
            c.orderingPerDay.forEach((v, i) => close(r.orderingPerDay[i], v, 'fixed ' + idx + ' ord ' + i));
            c.holdingPerDay.forEach((v, i) => close(r.holdingPerDay[i], v, 'fixed ' + idx + ' hold ' + i));
          }
          // Check all 14 trials against DECK_DATA.example.trials
          const h = M.heuristic(inst);
          const wantTrials = window.DECK_DATA.example.trials;
          if (h.trials.length !== wantTrials.length) errs.push('trial count mismatch');
          for (let i = 0; i < wantTrials.length; i++) {
            const g = h.trials[i], w = wantTrials[i];
            if (g.step !== w.step || g.kept !== w.kept) errs.push('trial ' + (i + 1) + ' step/kept');
            if (g.fText.join(',') !== w.f.join(',')) errs.push('trial ' + (i + 1) + ' f');
            if (Math.abs(g.cost - w.cost) > 0.01) errs.push('trial ' + (i + 1) + ' cost');
            if (Math.abs(g.t0 - w.t0) > 0.001) errs.push('trial ' + (i + 1) + ' t0');
            if (g.changed.join(',') !== w.changed.join(',')) errs.push('trial ' + (i + 1) + ' changed');
          }
          // Check 20,000 instances decoding
          const dec = M.decodeInstances();
          let above4 = 0, above5 = 0;
          for (let i = 0; i < dec.n; i++) {
            if (dec.gap1000[i] > 4000) above4++;
            if (dec.gap1000[i] > 5000) above5++;
          }
          if (dec.n !== 20000 || above4 !== 42 || above5 !== 15) {
            errs.push('instances mismatch: ' + dec.n + '/' + above4 + '/' + above5);
          }
          return { errs, cases: tv.cases.length, fixed: tv.fixedT0Cases.length, trials: h.trials.length };
        }""",
        VECTORS,
    )
    ok("model reproduces all 36 vector cases and 14 heuristic trials", not res["errs"], res["errs"][:5])
    ok("model: no console/page errors", not p.problems, p.problems)
    p.context.close()


def nav(b):
    p = open_page(b, FILE_URL, 1280, 720, reduced_motion="reduce")
    ok("lands immediately on slide 1", at(p) == 1 and count_text(p) == f"1 / {N}")
    for key, want in [
        ("ArrowRight", 2),
        ("ArrowDown", 3),
        ("Space", 4),
        ("PageDown", 5),
        ("ArrowLeft", 4),
        ("ArrowUp", 3),
        ("PageUp", 2),
        ("Shift+Space", 1),
        ("ArrowLeft", 1),
        ("End", N),
        ("ArrowRight", N),
        ("Home", 1),
    ]:
        p.keyboard.press(key)
        ok(f"key {key} -> {want}", at(p) == want and count_text(p) == f"{want} / {N}", (at(p), count_text(p)))

    # Edge clicks
    p.click("#edge-next")
    ok("right edge click advances", at(p) == 2, at(p))
    p.click("#edge-prev")
    ok("left edge click goes back", at(p) == 1, at(p))

    # Hash & reload
    p.goto(FILE_URL + "#7", wait_until="load")
    p.wait_for_timeout(120)
    ok("hash #7 opens slide 7", at(p) == 7 and count_text(p) == f"7 / {N}", at(p))
    p.reload(wait_until="load")
    p.wait_for_timeout(120)
    ok("reload keeps slide 7", at(p) == 7, at(p))

    # Overview O + arrows + Enter + button + Esc
    p.keyboard.press("o")
    p.wait_for_timeout(120)
    ok("O opens overview", p.evaluate("window.Deck.nav.isOverviewOpen()"))
    p.keyboard.press("ArrowRight")
    p.keyboard.press("Enter")
    p.wait_for_timeout(120)
    ok("overview arrow + Enter jumps to slide 8", at(p) == 8 and not p.evaluate("window.Deck.nav.isOverviewOpen()"), at(p))
    p.click("#btn-overview")
    p.wait_for_timeout(100)
    ok("overview button opens", p.evaluate("window.Deck.nav.isOverviewOpen()"))
    p.keyboard.press("Escape")
    p.wait_for_timeout(100)
    ok("Esc closes overview", not p.evaluate("window.Deck.nav.isOverviewOpen()"))

    # Full screen F + button
    p.keyboard.press("f")
    p.wait_for_timeout(200)
    ok("F opens fullscreen", p.evaluate("!!document.fullscreenElement"))
    p.click("#btn-full")
    p.wait_for_timeout(200)
    ok("button exits fullscreen", not p.evaluate("!!document.fullscreenElement"))

    # Fast repeated presses settle on one slide
    p.keyboard.press("Home")
    for _ in range(30):
        p.keyboard.press("ArrowRight")
    for _ in range(4):
        p.keyboard.press("ArrowLeft")
    p.wait_for_timeout(650)
    vis = p.evaluate("[...document.querySelectorAll('.slide')].filter(s => getComputedStyle(s).visibility === 'visible').length")
    ok("fast presses settle on slide 11 with 1 visible slide", at(p) == N - 4 and vis == 1, (at(p), vis))
    ok("hidden slides are inert", p.evaluate("[...document.querySelectorAll('.slide:not(.on)')].every(s => s.inert)"))
    ok("nav: no errors", not p.problems, p.problems)
    p.context.close()


def labs(b):
    p = open_page(b, FILE_URL, 1440, 900)
    # Slide 4: frequency lab
    p.evaluate("window.Deck.nav.go(3)")
    p.wait_for_timeout(200)
    expected_s4 = {
        1: ("3,970", "0", "3,970", "747"),
        2: ("1,985", "1,985", "3,970", "660"),
        3: ("1,323", "2,647", "3,970", "731"),
        4: ("993", "2,978", "3,970", "843"),
    }
    for fv, want in expected_s4.items():
        p.click(f"#s4-radios button[data-f='{fv}']")
        p.wait_for_timeout(80)
        got = (
            p.inner_text("#s4-st-ret").strip(),
            p.inner_text("#s4-st-wh").strip(),
            p.inner_text("#s4-st-tot").strip(),
            p.inner_text("#s4-c-tot").strip(),
        )
        ok(f"slide 4 f={fv} readouts", got == want, (got, want))

    # Radio keyboard arrow stays in radio group
    p.focus("#s4-radios button[data-f='2']")
    p.keyboard.press("ArrowRight")
    p.wait_for_timeout(80)
    ok("slide 4 radio ArrowRight changes f to 3 without leaving slide", at(p) == 4 and p.inner_text("#s4-c-tot").strip() == "731", (at(p), p.inner_text("#s4-c-tot")))

    # Slide 6: cost curve hover/focus probe
    p.evaluate("window.Deck.nav.go(5, {instant:true})")
    p.wait_for_timeout(120)
    p.focus("#fig-s6-curve")
    p.wait_for_timeout(80)
    r6 = p.inner_text("#s6-readout").strip()
    ok("slide 6 focus shows exact model readout", "Ordering" in r6 and "1,733.0" in r6, r6)

    # Slide 7: heuristic walk trials + right arrow still leaves slide
    p.evaluate("window.Deck.nav.go(6)")
    p.wait_for_timeout(150)
    p.click("#s7-marks button:nth-child(2)")  # Trial 1 (kept, 1564.03)
    p.wait_for_timeout(120)
    ok("slide 7 trial 1 shows 1,564.03", p.inner_text("#s7-cost").strip() == "1,564.03", p.inner_text("#s7-cost"))
    p.click("#s7-marks button:nth-child(10)")  # Trial 9 (kept, 1510.99)
    p.wait_for_timeout(120)
    ok("slide 7 trial 9 shows 1,510.99", p.inner_text("#s7-cost").strip() == "1,510.99", p.inner_text("#s7-cost"))
    p.keyboard.press("ArrowRight")
    p.wait_for_timeout(100)
    ok("slide 7 ArrowRight always advances to slide 8", at(p) == 8, at(p))

    # Slide 10: hover/focus column readout
    p.evaluate("window.Deck.nav.go(9)")
    p.wait_for_timeout(180)
    p.focus("#s10-overlay rect[role='button']:nth-of-type(10)")
    p.wait_for_timeout(80)
    r10 = p.inner_text("#s10-readout").strip()
    ok("slide 10 column focus shows N=50 stats", "N = 50" in r10 and "9.55%" in r10 and "94.8%" in r10, r10)

    # Slide 12: sensitivity multiplier radio group
    p.evaluate("window.Deck.nav.go(11)")
    p.wait_for_timeout(200)
    p.click("#s12-radios button[data-factor='0.5']")
    p.wait_for_timeout(520)
    t12_05 = p.inner_text("#fig-s12-bars")
    ok("slide 12 x0.5 changes label to Demand and shows −29.3%", "Demand" in t12_05 and "retailer holding cost" not in t12_05 and "−29.3%" in t12_05, t12_05)
    p.click("#s12-radios button[data-factor='2']")
    p.wait_for_timeout(520)
    t12_2 = p.inner_text("#fig-s12-bars")
    ok("slide 12 x2 restores label and shows +41.4%", "Demand, or retailer holding cost" in t12_2 and "+41.4%" in t12_2 and "+37.9%" in t12_2 and "+4.7%" in t12_2, t12_2)
    ok("labs: no errors", not p.problems, p.problems)
    p.context.close()


LAYOUT_JS = """() => {
  const s = document.querySelector('.slide.on');
  const W = innerWidth, H = innerHeight, port = H > W;
  const out = [];
  const trackTop = document.getElementById('progress-track').getBoundingClientRect().top;
  const chromeRect = document.getElementById('chrome').getBoundingClientRect();

  const seen = (el) => {
    for (let x = el; x && x !== s; x = x.parentElement) {
      if (x.classList && (x.classList.contains('katex-mathml') || x.classList.contains('sr-only'))) return false;
      const cs = getComputedStyle(x);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    return true;
  };

  // Collect HTML text boxes (skip KaTeX internal spans for overlap check; check formula-box as unit)
  const htmlBoxes = [];
  const walk = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode;
    const e = t.parentElement;
    if (!t.data.trim() || !seen(e)) continue;
    if (e.closest('svg') || e.closest('.katex-mathml') || e.closest('.katex-html')) continue;
    const r = document.createRange();
    r.selectNodeContents(t);
    for (const b of r.getClientRects()) {
      if (b.width < 1 || b.height < 1) continue;
      htmlBoxes.push([t.data.trim(), b, parseFloat(getComputedStyle(e).fontSize)]);
    }
  }

  // Also inspect formula boxes & SVG text nodes
  const svgTexts = [];
  for (const tn of s.querySelectorAll('svg text')) {
    if (!tn.textContent.trim() || !seen(tn)) continue;
    const b = tn.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    const svg = tn.ownerSVGElement;
    const vb = svg && svg.viewBox && svg.viewBox.baseVal;
    const sr = svg ? svg.getBoundingClientRect() : null;
    let pxSize = parseFloat(getComputedStyle(tn).fontSize);
    if (vb && vb.width > 0 && sr && sr.width > 0) {
      const scale = Math.min(sr.width / vb.width, sr.height / vb.height);
      const attrFs = parseFloat(tn.getAttribute('font-size') || pxSize);
      pxSize = attrFs * scale;
    }
    svgTexts.push([tn.textContent.trim(), b, pxSize]);
  }

  const allTexts = [...htmlBoxes, ...svgTexts];

  for (const [txt, b] of allTexts) {
    if (b.left < -2 || b.right > W + 2) out.push('outside-x: ' + txt);
    if (!port && (b.top < -2 || b.bottom > trackTop + 2)) out.push('outside-y: ' + txt);
  }

  // Check pairwise overlaps among HTML text boxes (and separately among SVG text labels)
  function checkOverlaps(list, kind) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i][1], b = list[j][1];
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 3 && oy > Math.min(a.height, b.height) * 0.28) {
          // Ignore halo duplicate SVG text (exact same string at exact same coords)
          if (kind === 'svg' && list[i][0] === list[j][0] && Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2) continue;
          out.push(kind + '-overlap: ' + list[i][0] + ' / ' + list[j][0]);
        }
      }
    }
  }
  checkOverlaps(htmlBoxes, 'html');
  checkOverlaps(svgTexts, 'svg');

  if (s.scrollWidth > s.clientWidth + 2) out.push('scrolls sideways');
  if (port && allTexts.length) {
    s.scrollTop = 1e5;
    const lastBot = Math.max(...allTexts.map(x => x[1].bottom));
    s.scrollTop = 0;
  }

  const minHtml = htmlBoxes.length ? Math.min(...htmlBoxes.map(x => x[2])) : 99;
  const minSvg = svgTexts.length ? Math.min(...svgTexts.map(x => x[2])) : 99;
  return { out, min: Math.min(minHtml, minSvg), minHtml, minSvg };
}"""

SIZES = [(1920, 1080), (1440, 900), (1280, 720), (1024, 768), (390, 844)]


def layout(b, sizes=SIZES):
    for w, h in sizes:
        p = open_page(b, FILE_URL, w, h, reduced_motion="reduce")
        if (w, h) == (1920, 1080):
            s1_text = p.inner_text("#s1")
            for name in NAMES:
                ok(f"presenter name complete: {name}", name in s1_text, s1_text)
        for n in range(1, N + 1):
            p.evaluate(f"window.Deck.nav.go({n - 1}, {{instant:true}})")
            p.wait_for_timeout(80)
            r = p.evaluate(LAYOUT_JS)
            grounds = p.evaluate(
                """() => ['html', 'body', '.slide.on', '#overview'].map(
                  q => getComputedStyle(document.querySelector(q)).backgroundColor)"""
            )
            ok(f"white background {w}x{h} slide {n}", set(grounds) == {"rgb(255, 255, 255)"}, grounds)
            ok(f"layout {w}x{h} slide {n}", not r["out"], r["out"][:5])
            if (w, h) == (1920, 1080):
                ok(
                    f"min text >= 26px on slide {n} (html={r['minHtml']:.1f}, svg={r['minSvg']:.1f})",
                    r["minHtml"] >= 26.0 and r["minSvg"] >= 26.0,
                    (r["minHtml"], r["minSvg"]),
                )
            if h > w:
                ok(f"min html text >= 12px on phone slide {n}", r["minHtml"] >= 12.0, r["minHtml"])
        ok(f"layout {w}x{h}: no errors", not p.problems, p.problems)
        p.context.close()


def serve(b):
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(QuietHandler, directory=str(SITE_DIR))
    class QuietServer(socketserver.TCPServer):
        allow_reuse_address = True
        def handle_error(self, request, client_address):
            pass
    httpd = QuietServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    try:
        base = f"http://127.0.0.1:{port}"
        with urllib.request.urlopen(base + "/") as resp:
            resp.read()
            ok("root site/index.html answers 200", resp.status == 200)

        p = open_page(b, base + "/inventory/", 1440, 900, reduced_motion="reduce")
        for n in range(1, N + 1):
            p.evaluate(f"window.Deck.nav.go({n - 1}, {{instant:true}})")
            p.wait_for_timeout(50)
        ok("served /inventory/: zero 404, zero outside requests, zero console errors", not p.problems, p.problems)
        p.context.close()

        pf = open_page(b, FILE_URL, 1440, 900, reduced_motion="reduce")
        for n in range(1, N + 1):
            pf.evaluate(f"window.Deck.nav.go({n - 1}, {{instant:true}})")
            pf.wait_for_timeout(50)
        ok("file:// open: zero console errors across all 15 slides", not pf.problems, pf.problems)
        pf.context.close()
    finally:
        httpd.shutdown()
        httpd.server_close()


def engines(pw):
    for name in ("webkit", "firefox"):
        try:
            br = getattr(pw, name).launch()
            br.new_page().close()
        except Exception as e:
            print("SKIPPED", name, "does not start here:", str(e).splitlines()[0])
            continue
        p = open_page(br, FILE_URL, 1440, 900, reduced_motion="reduce")
        for n in range(1, N + 1):
            ok(f"{name} slide {n}", at(p) == n, at(p))
            if n < N:
                p.keyboard.press("ArrowRight")
                p.wait_for_timeout(40)
        ok(f"{name}: no errors", not p.problems, p.problems)
        p.context.close()
        layout(br, [(1440, 900), (390, 844)])
        br.close()
        print(name, "checked")


if __name__ == "__main__":
    groups = sys.argv[1:] or ["model", "nav", "labs", "layout", "serve", "engines"]
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for g in groups:
            if g == "engines":
                engines(pw)
            else:
                globals()[g](b)
        b.close()
    print(f"{' '.join(groups)}: {total - len(bad)} of {total} passed")
    sys.exit(bool(bad))
