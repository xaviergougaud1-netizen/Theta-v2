import fr.xaviergougaud.theta.*; import org.json.*; import java.util.*;
public class T { public static void main(String[] a) throws Exception {
 JSONObject d=new JSONObject("{\"grille\":{\"d\":\"08:00\",\"f\":\"12:00\"},\"days\":{\"2026-12-14\":{\"evts\":[{\"k\":\"evt\",\"id\":\"e1\",\"t\":\"Réunion\",\"h\":\"09:00\",\"fin\":\"10:30\"},{\"k\":\"evt\",\"id\":\"e2\",\"t\":\"Anniv\",\"h\":\"\"},{\"k\":\"evt\",\"id\":\"e3\",\"t\":\"Tôt\",\"h\":\"07:15\",\"fin\":\"07:45\"}],\"taches\":[{\"k\":\"tache\",\"id\":\"t1\",\"t\":\"Copies\",\"h\":\"10:30\",\"fin\":\"11:00\"}],\"rappels\":[{\"k\":\"rappel\",\"id\":\"r1\",\"t\":\"Appeler\",\"h\":\"09:10\"}]}}}");
 for(int pas: new int[]{30,60}){ System.out.println("--- pas "+pas);
 List<ThetaWidgetGrille.Case> l=ThetaWidgetGrille.construire(d,"2026-12-14",Arrays.asList("evts","taches","rappels"),pas,null,9*60+45);
 for(ThetaWidgetGrille.Case c:l) System.out.println((c.maint?">":" ")+"["+c.h+"] "+(c.libre?"LIBRE "+c.start:c.journee?"JOURNEE "+c.texte:(c.suite?"suite ":"bloc ")+c.texte+" ("+c.id+")"));
 System.out.println("scroll "+ThetaWidgetGrille.versMaintenant(l)+" n="+l.size());}
 System.out.println(ThetaWidgetGrille.construire(d,"2026-12-20",Arrays.asList("evts"),30,null,-1).size()+" (jour absent)");
 System.out.println(ThetaWidgetGrille.construire(null,"x",Arrays.asList("evts"),30,null,-1).size()+" (pas de données)");
}}
