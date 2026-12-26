from phreeqpy.iphreeqc.phreeqc_dll import IPhreeqc
import sys
p=IPhreeqc(sys.argv[1])
db='''SOLUTION_MASTER_SPECIES
H H+ -1 H 1.008
H(0) H2 0 H
O(0) O2 0 O
H(1) H+ -1 H
E e- 0 0 0
O H2O 0 O 16
O(-2) H2O 0 O
Ca Ca+2 0 Ca 40.08
C CO3-2 2 HCO3 12.01
Na Na+ 0 Na 22.99
Cl Cl- 0 Cl 35.45
SOLUTION_SPECIES
H+ = H+
log_k 0
H2O = H2O
log_k 0
2H+ + 2e- = H2
log_k -3.15
2H2O = O2 + 4H+ + 4e-
log_k -86.08
e- = e-
log_k 0
Na+ = Na+
log_k 0
Cl- = Cl-
log_k 0
Ca+2 = Ca+2
log_k 0
CO3-2 = CO3-2
log_k 0
H2O = OH- + H+
log_k -14
CO3-2 + H+ = HCO3-
log_k 10.329
CO3-2 + 2H+ = CO2 + H2O
log_k 16.681
-gamma 0 0
PHASES
Calcite
CaCO3 = Ca+2 + CO3-2
log_k -8.45
Aragonite
CaCO3 = Ca+2 + CO3-2
log_k -8.336
END'''
p.load_database_string(db)
print(p.get_error_string())
p.run_string('''SOLUTION 1
temp 25
units mol/kgw
pH 8 charge
Ca 0.001
C 0.002
Na 0.002
Cl 0.002
SELECTED_OUTPUT
-reset false
-high_precision true
-pH true
-ionic_strength true
-molalities HCO3- CO3-2 CO2
-si Calcite Aragonite
END''')
print(p.get_selected_output_array())

# Use the same polynomial values at 298.15 K as the bank.
from pathlib import Path
import json
records={line:(analytic if analytic is not None else raw) for line,phase,eq,raw,analytic in json.loads((Path(__file__).resolve().parents[1]/'dist'/'equilibria.json').read_bytes())['records']['phreeqc']}
for key,old in [(212,'-14'),(235,'10.329'),(242,'16.681'),(970,'-8.45'),(975,'-8.336')]:
    db=db.replace('log_k '+old+'\n','log_k '+str(records[key])+'\n')
p.load_database_string(db)
if p.get_error_string(): raise ValueError(p.get_error_string())
p.run_string("""SOLUTION 2
temp 25
units mol/kgw
pH 8 charge
Ca 0.001
C 0.002
Na 0.002
Cl 0.002
EQUILIBRIUM_PHASES 2
Calcite 0 0
SELECTED_OUTPUT
-reset false
-high_precision true
-pH true
-ionic_strength true
-molalities HCO3- CO3-2 CO2 Ca+2
-si Calcite Aragonite
-equilibrium_phases Calcite
END""")
print(p.get_selected_output_array())
