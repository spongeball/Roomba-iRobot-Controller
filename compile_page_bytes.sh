#!/bin/bash

cd ./controller/

# build options below for the JS page using vite, uncomment to enable options

export VITE_APP_ON_DEVICE=1
export COMPRESSION_ENABLED=TRUE # uses gz compression

npm run build

if [ ! -z "${COMPRESSION_ENABLED}" ]; then
    echo "Compressing index.html"
    gzip -c -9 toESP32/index.html > toESP32/index.html.gz
    xxd -i toESP32/index.html.gz > toESP32/index.h
else
    echo "Not compressing index.html"
    xxd -i toESP32/index.html > toESP32/index.h
fi

echo "Adding const to index.h"
if [[ "$OSTYPE" == "darwin"* ]]; then
    sed -i '' '1s/^/const /' toESP32/index.h
else
    sed -i '1s/^/const /' toESP32/index.h
fi

cp toESP32/index.h ../src/index.h

# Copy gzipped asset to data/ for LittleFS filesystem upload (pio run -t uploadfs)
mkdir -p ../data
cp toESP32/index.html.gz ../data/index.html.gz
