using UnityEngine;
using System.Linq;
public class Faulty : MonoBehaviour {
    int[] hp = new int[4]; // field: fine
    void Update() {
        var body = GetComponent<Rigidbody>();
        var alive = hp.Where(h => h > 0).ToList();
        Show(alive.Count);
    }
    void Show(int n) { var s = "alive " + n; Debug.Log(s); var spark = Instantiate(gameObject); var buf = new float[64]; }
}
