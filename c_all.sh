cd "$1/wt/c"; U=http://127.0.0.1:8765/wt/c
run(){ local n=$1; shift; local o; o=$(timeout 420 "$@" 2>&1 | tail -4); echo "[$n] $o"; }
export MR_URL=$U/page.html
node --test boq/tests/*.test.js 2>&1 | grep -E "^# (tests|pass|fail)"
for t in r1_home_roles r2_eng_reports r3_schedule_layout r4_numbers_locale r5_ckb_dates r6_room_type r7_money_agree r8_schedule_words g_golden t1_data t6_alerts t5_money t7_compat p7_oldapp; do case $t in t*) export MR_NOW=2026-12-02T10:30:00Z;; *) unset MR_NOW;; esac; run $t node -r ./tests_mr/shiftdate.js tests_mr/$t.js; done
unset MR_NOW; export MR_URL=$U/page_boq.html
for t in b1_cut b3_shape r6_room_type b4_backup; do run boq:$t node tests_mr/$t.js; done
echo ALLDONE
