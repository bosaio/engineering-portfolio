import {defineType,defineField} from 'sanity'
const str=(name:string,title=name)=>({name,title,type:'string',validation:(r:any)=>r.required()})
const txt=(name:string,title=name)=>({...str(name,title),type:'text'})
const collection=(name:string,objectName:string,fields:any[])=>({name,type:'array',of:[{type:'object',name:objectName,fields}],validation:(r:any)=>r.required().min(1)})
export const profile=defineType({name:'profile',title:'Professional profile',type:'document',fields:[
 ...['name','jobTitle','headline','seoTitle','ogTitle','email'].map(n=>defineField(str(n))),
 ...['lede','seoDescription','ogDescription','metricCaption'].map(n=>defineField(txt(n))),
 defineField(collection('sections','profileSection',[str('heading'),collection('paragraphs','profileParagraph',[collection('spans','profileSpan',[txt('text'),{name:'href',type:'string'}])])])),
 defineField(collection('metrics','profileMetric',[str('value'),txt('description')])),
 defineField(collection('questions','profileQuestion',[str('question'),txt('answer'),{name:'expanded',type:'boolean'}])),
 defineField(collection('timeline','profileRole',[str('dateLabel'),str('dateTime'),str('title'),{name:'description',type:'text'},{...str('kind'),options:{list:['experience','education']}}])),
 defineField(collection('links','professionalLink',[str('label'),str('href')])),
 defineField(collection('schools','profileSchool',[str('name'),{...str('kind'),options:{list:['CollegeOrUniversity','EducationalOrganization']}}]))
]})
