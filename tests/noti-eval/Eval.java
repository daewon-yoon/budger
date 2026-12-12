package io.github.daewonyoon.budger;
import java.nio.file.*; import java.util.*;
/** set.tsv(base64 pkg,label,title,text 한 줄씩) → 각 줄 등급(0 버림/1 애매/2 결제) */
public class Eval { public static void main(String[] a) throws Exception {
  Base64.Decoder d = Base64.getDecoder(); StringBuilder o = new StringBuilder();
  for (String l : Files.readAllLines(Paths.get(a[0]))) { String[] f = l.split("\t", -1);
    String[] v = new String[4]; for (int i = 0; i < 4; i++) v[i] = new String(d.decode(f[i]), "UTF-8");
    o.append(Fin.route(v[0], v[1], v[2], v[3])).append('\n'); }
  System.out.print(o);
} }
