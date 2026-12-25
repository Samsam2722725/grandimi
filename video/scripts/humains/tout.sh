P=bl/bin/python
$P scene.py g 0/1/0/146 864 12 gens > g.log 2>&1
$P scene.py zf 0/1/146/169 864 12 plein > zf.log 2>&1
$P scene.py fin 7.05, 1080 40 plein > fin.log 2>&1
echo ok > fini
