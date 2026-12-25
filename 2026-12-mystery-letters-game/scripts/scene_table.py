"""위에서 내려다본 책상 면. 사용: python scene_table.py 출력폴더 가로 샘플수"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_common import *
out, W, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
s = reset()
w = s.world.node_tree.nodes[0]; w.inputs[0].default_value = (.10, .15, .28, 1); w.inputs[1].default_value = .12
desk = wood("desk", (.035, .016, .008), (.17, .082, .036), .5)
box(0, 0, -.4, 40, 30, .4, desk, 0)
light("SPOT", (-5.2, 6.6, 7.5), (-.6, 0, 0), 7000, (1, .68, .37), .5, 2.3, 1)
light("AREA", (6, -8, 12), (2, 0, 0), 260, (.45, .6, 1), 10)
camera((0, 0, 24), (0, .0001, 0), 42)
render(os.path.join(out, "table.png"), W, W * 5 // 8, SPP)
