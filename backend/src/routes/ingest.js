import{Router} from express;
import { IngestRequestSchema } from "../models/schema";
import { fetchDefaultBranch , fetchRawFileContent , fetchFileTree, githubHeaders, parseGithubUrl } from "../services/githubClient";

const router = Router();

router.post("/ingest",async (req,res)=>{
const parsed= IngestRequestSchema.safeParse(req.body);
if(!parsed.success){
    return res.status(400).json({detail:parsed.error.issues[0].message});
}
let owner , repo;
try{
 ({owner,repo}=parseGithubUrl(parsed.data.repo_url));
}catch(err){
    return res.status(400).json({detail: err.message});
}
try{
    const branch=await getDefaultBranch(owner,repo);
    const tree=await fetchFileTree(owner,repo,branch);

    const filesOnly=tree.filter((item)=>item.type==="blob");

    return res.json(
        {
            owner,repo,branch,total_files:filesOnly.length,
            files:filesOnly,
        }
    );
} catch (err){
 const status=err.statusCode||500;
 return res.status(status).json({detail:err.message});
}
});

export default router;
