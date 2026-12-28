"use client";
import {useParams} from "next/navigation";
import Review from "../../Review";

export default function DocumentPage(){
 const {documentId}=useParams<{documentId:string}>();
 return <Review documentId={documentId}/>;
}
