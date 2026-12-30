# the four choices: one source for the page (build.py) and for the questions in the chat (python3 -B choices.py > questions.md)
# (header, question in the chat, heading on the page, line under it on the page, [(option, text, downside)]); the first option is the advice
Q=[
('First users','Who can use the B.A.B.Y BOQ app first?','Who can use the app first?','',[
 ('Ten engineers first','You invite about ten engineers. They use it free and we repair what they find. After at least two good weeks, when payment is ready, it opens for everybody.','the first money comes later, and you look after ten people.'),
 ('Everybody, with payment','It opens once, when plans, payment and receipts are ready. No test group to look after. You still approve each new person.','it opens later, and customers who paid find the faults that we missed.'),
 ('Everybody, free','Payment comes later, with the company app. More people may try it.','no income, you pay the monthly cost yourself, and later people may not want to pay.')]),
('Web address','Which web address shall the BOQ app get? Without our own address it cannot send e-mail, for example for a forgotten password. It is hard to change later.','Which web address?','Without our own address the app cannot send e-mail, for example for a forgotten password. It is hard to change later.',[
 ('babyboq.com','Nobody owns it today, about $12 a year. Short, and easy to say on the phone.','it says BOQ only. The company app may need a second address later.'),
 ('babyengineering.com','Somebody bought it on 14 September 2026. Choose this only if it was you. One address for all your apps, nothing to buy now.','longer to say on the phone. If it was not you, we cannot have it.'),
 ('babyengineering.app','Nobody owns it today, about $15 a year. One address for all your apps.','longer to say on the phone. People who type .com by habit come to another page, maybe a stranger\'s.')]),
('Database','From when do you pay for the database of the BOQ app? It is Supabase, $25 a month. You need a bank card that pays abroad. You can go from free to paid on any day.','From when do you pay for the database?','It is Supabase, $25 a month. You need a bank card that pays abroad. You can go from free to paid on any day.',[
 ('From the first user','Supabase makes a copy every day. The app also keeps running when few people use it.','you pay $25 every month from the start, also before any customer pays. If one bill is not paid, the app stops for everybody.'),
 ('When a customer pays','You pay nothing to Supabase until the first customer pays.','after about a week with little use the app stops until you start it by hand. Supabase makes no copy. Only our own night copy protects people\'s work.')]),
('Not paid','A customer\'s paid plan has ended. The 30 extra days are over too, and he has not paid. What can he still do? Nothing is deleted in either case.','A customer has not paid. What can he still do?','His paid plan has ended and the 30 extra days are over too. Nothing is deleted in either case.',[
 ('One project stays free','He chooses one project and goes on with it, like everybody on Free. He can read, print and export the others. This changes the rule you approved on 22 December.','he has less reason to pay again.'),
 ('Read only until he pays','He can read, print and export everything, but change nothing. This is the rule you approved on 22 December.','he may leave, or start again with a new free account.')]),
]
def page():
    o=''
    for h,q,t,l,ops in Q:
        o+='<li><h3>%s</h3>%s<div class="op%s">'%(t,'<p>%s</p>'%l if l else '',' o2' if len(ops)==2 else '')
        for i,(n,x,d) in enumerate(ops): o+='<div%s><b>%s%s</b>%s<em>Downside: %s</em></div>'%(' class="y"' if i==0 else '',n,' <i>my advice</i>' if i==0 else '',x,d)
        o+='</div></li>\n'
    return o.replace('e-mail','e‑mail')
if __name__=='__main__':
    print('# The four questions as they stand in the chat (AskUserQuestion). Made by S/docs/design2/choices.py\n')
    for k,(h,q,t,l,ops) in enumerate(Q,1):
        assert len(h)<=12; print('%d. header "%s": "%s"'%(k,h,q))
        for i,(n,x,d) in enumerate(ops): s='%s Downside: %s'%(x,d); print(' - "%s%s": "%s"  (%d words)'%(n,' (Recommended)' if i==0 else '',s,len(s.split())))
        print()
