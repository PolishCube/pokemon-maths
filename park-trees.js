// These outlines follow the painted island in world coordinates. Each
// layer meets the ground at its roots. A resident's feet set its depth.
const trees=[
  ['oak',650,39,480,180,211,`
    M658 147L665 131 686 116 685 104 704 90 709 78 740 71
    757 55 792 52 824 43 861 46 889 57 917 61 942 55 975 53
    1000 64 1020 70 1047 75 1068 91 1087 89 1100 101 1097 107
    1111 111 1114 125 1122 142 1110 140 1105 147 1093 145 1087 161
    1081 156 1078 161 1069 152 1053 157 1046 151 1034 151 1032 141
    1020 139 1009 132 997 137 984 147 981 143 963 137 955 148
    940 143 946 141Q926 129 912 143Q880 150 893 173L909 181 928 187
    906 186 926 199 905 193 912 212 898 198 881 194 873 210 863 196
    857 207 845 194 829 207 831 193 809 207 817 190 791 196
    Q827 179 826 159Q816 131 791 145L785 141 762 151 753 146 737 139
    728 147 721 145 713 154 703 151 701 158 687 151 683 156 677 149 667 152Z
    M746 133Q759 150 776 132Q760 138 746 133Z
    M818 121L840 137 830 119 825 125Z
    M891 128L883 136 910 124Z M910 126L923 125 932 120Z
    M969 135Q980 142 990 132Z`],
  ['grove',1236,117,167,120,229,`
    M1241 194L1249 180 1265 163 1277 146 1298 142 1310 128 1326 123
    1347 134 1355 139 1365 142 1385 159 1386 170 1397 182 1392 193
    1375 195 1364 207 1352 201 1340 207Q1326 216 1336 227L1322 223
    1311 229 1304 224 1292 228Q1318 213 1290 198L1280 195 1268 201
    1254 195 1247 199Z`],
  ['stream',884,283,195,91,365,`
    M888 335L898 320 901 303 913 319 920 312 935 286 942 304 950 294
    958 306 975 299 984 305 995 315 1016 314 1028 323 1040 317 1055 324
    1073 345 1063 354 1054 353 1034 365 1022 362 1000 371 983 365
    973 357 957 358 948 348 933 349 925 342 909 340Z`],
  ['pines',258,351,80,90,433,`
    M262 402L271 392 267 391 275 378 272 379 281 365 290 380 285 379
    295 392 300 385 296 385 304 373 300 373 310 354 320 371 317 370
    325 383 320 383 333 403 326 405 332 414 315 416 315 431 306 431
    305 416 294 420 293 410 279 414 277 406 267 411Z`],
  ['inner-palms',970,497,125,171,654,`
    M975 548Q990 512 1022 542Q1009 522 981 536Q1002 510 1026 535
    Q1018 513 985 520Q1009 493 1030 533Q1038 500 1068 503Q1043 510 1039 535
    Q1061 508 1087 541Q1061 521 1042 541Q1089 520 1094 568Q1072 539 1042 548
    Q1087 547 1078 590Q1061 559 1043 555L1037 578 1035 574 1031 587
    1027 580 1015 610Q1004 633 1002 649L989 653Q995 610 1016 563
    L1010 566 1003 580 1002 568 990 583 997 560 980 566Q990 541 1019 547
    Q998 532 975 548Z
    M1029 600Q1034 578 1056 593Q1045 579 1036 588Q1043 574 1056 585
    Q1060 568 1071 572L1064 587Q1079 577 1085 600L1073 593 1077 606
    1060 597Q1074 615 1075 637L1066 635Q1065 609 1056 601L1052 609
    1044 604 1035 611 1043 597Z`],
  ['west-palm',873,532,147,185,707,`
    M880 579Q888 546 929 563Q915 553 912 538Q937 541 942 564
    Q940 542 949 536Q956 546 953 567Q978 539 1001 564Q976 557 960 578
    Q1007 564 1014 600L1004 595 999 596 996 588 995 594 989 591 979 588
    978 594 955 591Q1005 601 998 632Q986 610 966 607Q998 630 987 653
    L980 639 978 647 972 631 969 635 965 616 958 636 954 631 951 642
    944 637 941 630Q923 662 933 701L916 707Q910 663 932 617L921 628
    919 620 914 621 906 632 907 624 899 639 899 629 891 646
    Q891 606 935 596Q904 593 878 616Q887 574 934 591Q913 574 898 583
    Q914 567 934 582Q919 559 880 579Z`],
  ['east-palms',1076,480,180,230,698,`
    M1086 543Q1105 505 1153 533Q1138 511 1114 510Q1142 490 1161 524
    Q1164 499 1149 486Q1174 493 1174 529Q1194 491 1235 518
    Q1202 508 1184 538Q1197 527 1208 540L1193 540Q1236 530 1247 580
    Q1215 548 1184 556L1193 567Q1226 553 1248 610L1240 605 1239 621
    1229 603 1226 605 1218 591 1214 595 1203 579Q1238 613 1219 648
    L1215 627 1213 635 1209 616 1206 624 1204 605 1200 612 1198 597
    1195 604 1187 586 1184 611 1180 604Q1171 647 1142 681L1120 695
    Q1147 635 1133 597L1130 589 1125 599 1123 594 1119 608 1117 600
    1103 623Q1101 584 1143 566Q1114 574 1094 601L1098 585 1084 593
    Q1091 556 1146 546L1120 541 1138 535Q1112 522 1086 543Z
    M1139 588Q1152 617 1136 671Q1166 626 1167 606L1153 611 1151 594
    1148 599 1146 587Z`]
];

// Hovering and gliding residents clear the treetops. They land for a stop.
export function depth(p){
  return p.kind==='fly'&&(p.action==='idle'||p.action==='move')?1024:Math.floor(p.at.y);
}

function behind(p,[,x,y,w,,root]){
  return depth(p)<root&&p.at.y>=y&&Math.abs(p.at.x-x-w/2)<(w+p.display)/2;
}

// A selected resident can rise above its neighbours, up to the nearest tree.
export function frontLimit(p){
  let limit=1026;
  for(const tree of trees)if(behind(p,tree))limit=Math.min(limit,tree[5]-1);
  return limit;
}

// Share the park's original texture. Only the outlined portions of the
// seven small rectangles are drawn a second time, at the depth of the roots.
export function plantTrees(terrain,pets,width,height){
  const art=new Image();
  const layers=trees.map(tree=>{
    const [name,x,y,w,h,root,d]=tree;
    const canvas=document.createElement('canvas');
    canvas.dataset.tree=name;
    canvas.setAttribute('aria-hidden','true');
    Object.assign(canvas.style,{left:x/width*100+'%',top:y/height*100+'%',
      width:w/width*100+'%',height:h/height*100+'%',zIndex:root});
    terrain.append(canvas);
    const ctx=canvas.getContext('2d'), outline=new Path2D(d);
    const visitors=new Set();
    let last;
    return (selected,changed)=>{
      // Skip the whole layer unless someone entered, moved under, or
      // left this tree. Changes to zoom or selection refresh all layers.
      if(changed&&!changed.some(p=>visitors.has(p)||behind(p,tree)))return;
      visitors.clear();
      const gaps=[];
      for(const p of pets){
        if(!behind(p,tree))continue;
        visitors.add(p);
        const cx=p.at.x, cy=p.at.y-p.display*(p.lane?p.lane.line/100-.48:.42);
        // Probe a small patch rather than a single pixel, for a gradual
        // change as the face passes under the edge of a branch.
        const step=p.display*.13;
        let cover=0;
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          if(ctx.isPointInPath(outline,cx+i*step,cy+j*step,'evenodd'))cover++;
        }
        if(cover)gaps.push([cx,cy,p.display,Math.min(1,cover/5)*(p===selected ? .98 : .92)]);
      }
      const key=gaps.join('|');
      if(last===key)return;
      if(last===undefined){
        canvas.width=Math.round(w*art.naturalWidth/width);
        canvas.height=Math.round(h*art.naturalHeight/height);
      }
      last=key;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.scale(canvas.width/w,canvas.height/h);
      ctx.translate(-x,-y);
      ctx.clip(outline,'evenodd');
      ctx.drawImage(art,0,0,width,height);
      // Keep leaf tips solid. Soften just the foliage covering the centre
      // of a resident so even a small one is easy to spot and tap.
      ctx.globalCompositeOperation='destination-out';
      for(const [cx,cy,size,opacity] of gaps){
        const r=size*.61;
        const fade=ctx.createRadialGradient(cx,cy,size*.3,cx,cy,r);
        fade.addColorStop(0,'rgba(0,0,0,'+opacity+')');
        fade.addColorStop(1,'transparent');
        ctx.fillStyle=fade;
        ctx.fillRect(cx-r,cy-r,r*2,r*2);
      }
      ctx.restore();
    };
  });
  let current;
  const refresh=(selected,changed)=>{
    current=selected;
    if(art.complete&&art.naturalWidth)for(const draw of layers)draw(selected,changed);
  };
  art.onload=()=>refresh(current);
  art.src=new URL('./art/park.webp',import.meta.url).href;
  return refresh;
}
