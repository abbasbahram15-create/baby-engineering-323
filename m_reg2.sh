cd /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/wt/m; P=$1; export MR_URL=http://127.0.0.1:8765/$P
for t in g_golden m2_sub r1_home_roles r5_ckb_dates r7_money_agree; do echo "[$t] $(timeout 300 node tests_mr/$t.js 2>&1 | tail -3 | cut -c1-500)"; done
for t in t7_compat t6_alerts t8_crawl; do echo "[$t] $(MR_NOW=2026-12-02T10:30:00Z timeout 900 node -r ./tests_mr/shiftdate.js tests_mr/$t.js 2>&1 | tail -3| cut -c1-500)"; done
for t in test28 test28c test29 test31 test31b test32 test34 test37 test38; do sed "s#http://127.0.0.1:8765/page.html#http://127.0.0.1:8765/$P#g;s#http://localhost:8765/page.html#http://127.0.0.1:8765/$P#g" $t.js > zz_$t.js; echo "[$t] $(timeout 300 node zz_$t.js 2>&1 | tail -4 | cut -c1-400)"; rm zz_$t.js; done; echo REGDONE
