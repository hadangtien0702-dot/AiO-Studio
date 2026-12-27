# quay1.sh <ma> [so doan=5] : quay 1 video bang nhieu Chrome song song roi noi lai
cd "$(dirname "$0")"; m=$1; n=${2:-5}; for i in $(seq 0 $((n-1))); do DOAN=$i/$n node quay.mjs 8148 1 $m & done; wait
for i in $(seq 0 $((n-1))); do echo "file '$m.$i.mp4'"; done > out/tho/$m.txt; ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i out/tho/$m.txt -c copy out/tho/$m.mp4 && python tron.py $m
